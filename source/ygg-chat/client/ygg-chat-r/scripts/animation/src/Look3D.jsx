import React, {createContext, useContext, useEffect, useLayoutEffect, useMemo} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {BufferAttribute, BufferGeometry, Color, DataTexture, NearestFilter, PMREMGenerator, RedFormat, Scene, Vector2, Vector3} from 'three';
import {Sky} from 'three/examples/jsm/objects/Sky.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/examples/jsm/postprocessing/GTAOPass.js';
import {BokehPass} from 'three/examples/jsm/postprocessing/BokehPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {worldPose} from '../lib/scene.mjs';

/** Scene-wide look shared with materials inside the canvas (toon shading). */
export const LookContext = createContext({toon: false});
export const useLook = () => useContext(LookContext);
let gradient;
/** Three-step light ramp for cartoon shading. */
export function toonGradient() {
  if (!gradient) { gradient = new DataTexture(new Uint8Array([70, 160, 255]), 3, 1, RedFormat); gradient.minFilter = gradient.magFilter = NearestFilter; gradient.needsUpdate = true; }
  return gradient;
}

// Sun height/azimuth for the sky shader, horizon colour for fog, and how strongly the sky lights reflections.
export const SKIES = {
  day: {elevation: 42, azimuth: 320, turbidity: 6, rayleigh: 1.4, mie: .004, horizon: '#c8dbea', env: .35, brightness: .22},
  sunset: {elevation: 3.5, azimuth: 250, turbidity: 9, rayleigh: 2.8, mie: .006, horizon: '#e7a27c', env: .5, brightness: 1},
  night: {elevation: -7, azimuth: 200, turbidity: 2, rayleigh: .25, mie: .003, horizon: '#101828', env: .25, brightness: 1},
  studio: null
};
export const skyFor = scene => scene.look?.sky && scene.lighting ? SKIES[scene.lighting.preset] : null;
export const sunDirection = sky => { const phi = (90 - sky.elevation) * Math.PI / 180, theta = sky.azimuth * Math.PI / 180; return new Vector3().setFromSphericalCoords(1, phi, theta); };

/** Sky dome with a brightness factor (a high sun is far brighter than the scene's lights) and built-in clouds. */
function makeSky(sky, coverage) {
  const mesh = new Sky(); mesh.scale.setScalar(320);
  const m = mesh.material, u = m.uniforms;
  m.fragmentShader = 'uniform float skyBrightness;\n' + m.fragmentShader.replace('gl_FragColor = vec4( texColor, 1.0 );', 'gl_FragColor = vec4( texColor * skyBrightness, 1.0 );');
  u.skyBrightness = {value: sky.brightness};
  u.turbidity.value = sky.turbidity; u.rayleigh.value = sky.rayleigh; u.mieCoefficient.value = sky.mie; u.mieDirectionalG.value = .8;
  u.sunPosition.value.copy(sunDirection(sky)); u.showSunDisc.value = sky.elevation < 10 ? 1 : 0;
  u.cloudCoverage.value = coverage; u.cloudDensity.value = coverage ? .55 : 0;
  return mesh;
}
const coverageFor = scene => Math.min(.85, (scene.look?.clouds ?? 0) / 12);
/** Physically based sky dome plus matching image-based lighting; without a sky, a soft studio environment. */
export function SkyAndEnvironment({scene: data, time}) {
  const {gl, scene} = useThree(), sky = skyFor(data), coverage = coverageFor(data);
  const dome = useMemo(() => sky ? makeSky(sky, coverage) : null, [sky, coverage]);
  // Clouds drift with video time, so preview and export show the same sky.
  if (dome) dome.material.uniforms.time.value = time * 40;
  useLayoutEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const source = new Scene();
    if (sky) source.add(makeSky(sky, coverage)); else source.add(new RoomEnvironment());
    const target = pmrem.fromScene(source, 0, .1, 1000);
    scene.environment = target.texture; scene.environmentIntensity = sky ? sky.env : .35;
    return () => { scene.environment = null; target.dispose(); pmrem.dispose(); };
  }, [gl, scene, sky, coverage]);
  return dome ? <primitive object={dome}/> : null;
}
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
/** Stars for night skies: fixed points on a far dome, gently twinkling. */
export function Stars({time}) {
  const geometry = useMemo(() => {
    const count = 1400, pos = new Float32Array(count * 3), g = new BufferGeometry();
    for (let i = 0; i < count; i++) { const v = new Vector3().setFromSphericalCoords(280, Math.acos(hash(i, 1) * .95), hash(i, 2) * Math.PI * 2); pos.set([v.x, v.y, v.z], i * 3); }
    g.setAttribute('position', new BufferAttribute(pos, 3)); return g;
  }, []);
  return <points geometry={geometry} frustumCulled={false}><pointsMaterial color="#ffffff" size={1.4 + .3 * Math.sin(time * 2)} sizeAttenuation={false} transparent opacity={.85} fog={false} depthWrite={false}/></points>;
}
/** Deterministic cloud placements high above the scene, drifting slowly. */
export function cloudPlacements(count, time) {
  return Array.from({length: count}, (_, i) => {
    const angle = hash(i, 3) * Math.PI * 2, radius = 50 + hash(i, 4) * 70;
    return {id: 'sky-cloud-' + i, kind: 'model', model: 'cloud', x: Math.cos(angle) * radius + time * (.4 + hash(i, 5) * .5), y: 24 + hash(i, 6) * 16, z: Math.sin(angle) * radius - 20, scale: 2.5 + hash(i, 7) * 3, rotation: hash(i, 8) * 360};
  });
}

/**
 * Post-processing chain (ambient occlusion → depth of field → bloom → tone mapping). It takes over rendering via a
 * priority-1 frame callback, which Remotion's manual frame advance also drives during export.
 */
export function PostFX({scene: data, time}) {
  const {gl, scene, camera, size} = useThree(), look = data.look ?? {};
  const composer = useMemo(() => {
    const fx = new EffectComposer(gl); fx.setPixelRatio(1); fx.setSize(size.width, size.height);
    fx.addPass(new RenderPass(scene, camera));
    if (look.ao) { const ao = new GTAOPass(scene, camera, size.width, size.height); ao.blendIntensity = .9; fx.addPass(ao); }
    if (look.blur && look.focus !== undefined) fx.addPass(Object.assign(new BokehPass(scene, camera, {focus: 10, aperture: look.blur * .004, maxblur: .012}), {name: 'bokeh'}));
    if (look.bloom) fx.addPass(new UnrealBloomPass(new Vector2(size.width, size.height), look.bloom, .55, .95));
    fx.addPass(new OutputPass());
    return fx;
  }, [gl, scene, camera, size.width, size.height, look.ao, look.blur, look.focus !== undefined, look.bloom]);
  useEffect(() => () => composer.dispose(), [composer]);
  useLayoutEffect(() => {
    const bokeh = composer.passes.find(p => p.name === 'bokeh');
    if (!bokeh) return;
    let distance = typeof look.focus === 'number' ? look.focus : 10;
    if (typeof look.focus === 'string') { const node = data.nodes.find(n => n.id === look.focus); if (node) { const p = worldPose(data, node, time); distance = camera.position.distanceTo(new Vector3(p.x, p.y + 1, p.z)); } }
    bokeh.uniforms.focus.value = distance;
  });
  useFrame(() => composer.render(), 1);
  return null;
}
export const needsPostFX = scene => !!(scene.look && (scene.look.ao || scene.look.bloom || (scene.look.blur && scene.look.focus !== undefined)));
export const fogColor = (scene, sky) => new Color(sky ? sky.horizon : scene.background);
