import React, {useLayoutEffect, useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {pose, walkRig, actionState, worldPose, cameraAt} from '../lib/scene.mjs';
import {Model3D} from './Model3D.jsx';
import {Effect3D} from './Effect3D.jsx';
import {LookContext, useLook, toonGradient, SkyAndEnvironment, Stars, PostFX, needsPostFX, skyFor, sunDirection, fogColor} from './Look3D.jsx';
import {surfaceTexture, TILE} from './textures.js';
import {PCFShadowMap} from 'three';

const RAD = Math.PI / 180;
const FINISH = {matte: {roughness: .85, metalness: 0}, shiny: {roughness: .2, metalness: .05}, metal: {roughness: .32, metalness: .5}, glow: {roughness: .5, metalness: 0}};

/** A texture copy repeated to keep one tile per TILE metres on this object. */
function useSurface(kind, across, along) {
  return useMemo(() => {
    if (!kind) return null;
    const t = surfaceTexture(kind).clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, across / TILE[kind]), Math.max(1, along / TILE[kind])); return t;
  }, [kind, across, along]);
}
function Material({color, opacity = 1, finish = 'matte', map = null}) {
  const f = FINISH[finish] ?? FINISH.matte, {toon} = useLook();
  if (toon) return <meshToonMaterial color={color} map={map} gradientMap={toonGradient()} emissive={finish === 'glow' ? color : '#000000'} emissiveIntensity={finish === 'glow' ? 1 : 0} transparent={opacity < 1} opacity={opacity}/>;
  return <meshStandardMaterial map={map} bumpMap={map} bumpScale={map ? .6 : 1} color={color} roughness={f.roughness} metalness={f.metalness} emissive={finish === 'glow' ? color : '#000000'} emissiveIntensity={finish === 'glow' ? 1.2 : 0} transparent={opacity < 1} opacity={opacity}/>;
}
/** Every solid part casts and receives shadows; it costs nothing when shadows are off. */
function Part({children, ...props}) { return <mesh castShadow receiveShadow {...props}>{children}</mesh>; }

function Figure({node, time}) {
  const rig = walkRig(node, time), act = actionState(node, time), opacity = node.opacity ?? 1;
  const shirt = <Material color={node.color ?? '#2768db'} opacity={opacity} finish={node.finish}/>;
  const trousers = <Material color={node.accent ?? '#33415c'} opacity={opacity}/>;
  const skin = <Material color={node.skin ?? '#e8b48f'} opacity={opacity}/>;
  const shoe = <Material color="#2b2b2b" opacity={opacity}/>;
  let lift = rig.bob, headNod = 0;
  const thigh = [...rig.thigh], knee = [...rig.knee], shoulderX = [...rig.shoulder], shoulderZ = [.08, .08], elbowX = [...rig.elbow], elbowZ = [0, 0];
  // Index 0 is the character's right side (world -X when facing +Z).
  const blend = (list, i, value, env) => { list[i] = list[i] * (1 - env) + value * env; };
  if (act.jump) {
    const {env, progress} = act.jump, air = Math.sin(Math.PI * progress);
    lift += air * .65 * env;
    for (const i of [0, 1]) { blend(thigh, i, -.55 * air, env); blend(knee, i, .3 + .8 * air, env); blend(shoulderX, i, -2.6 * air, env); blend(elbowX, i, -.2, env); }
  }
  if (act.wave) {
    const {env, elapsed} = act.wave;
    blend(shoulderZ, 0, 2.5, env); blend(shoulderX, 0, -.15, env); blend(elbowX, 0, -.1, env); blend(elbowZ, 0, .35 + .4 * Math.sin(elapsed * Math.PI * 5), env);
  }
  if (act.clap) {
    const {env, elapsed} = act.clap, open = .5 + .5 * Math.sin(elapsed * Math.PI * 6);
    for (const i of [0, 1]) { blend(shoulderX, i, -1.25, env); blend(shoulderZ, i, -(.25 + .3 * open), env); blend(elbowX, i, -.6, env); }
  }
  if (act.nod) headNod = Math.sin(act.nod.elapsed * Math.PI * 4) * .28 * act.nod.env;
  return <group position={[0, lift, 0]}>
    {[0, 1].map(i => { const side = i === 0 ? -1 : 1; return <group key={'leg' + i} position={[side * .11, .92, 0]} rotation={[thigh[i], 0, 0]}>
      <Part position={[0, -.21, 0]}><capsuleGeometry args={[.075, .3, 6, 12]}/>{trousers}</Part>
      <group position={[0, -.43, 0]} rotation={[knee[i], 0, 0]}>
        <Part position={[0, -.2, 0]}><capsuleGeometry args={[.065, .3, 6, 12]}/>{trousers}</Part>
        <Part position={[0, -.44, .05]}><boxGeometry args={[.12, .08, .25]}/>{shoe}</Part>
      </group>
    </group>; })}
    <group position={[0, .92, 0]} rotation={[rig.lean, 0, rig.sway]}>
      <Part position={[0, .04, 0]}><sphereGeometry args={[.15, 16, 12]}/>{trousers}</Part>
      <Part position={[0, .33, 0]}><capsuleGeometry args={[.165, .3, 8, 16]}/>{shirt}</Part>
      {[0, 1].map(i => { const side = i === 0 ? -1 : 1; return <group key={'arm' + i} position={[side * .23, .55, 0]} rotation={[shoulderX[i], 0, side * shoulderZ[i]]}>
        <Part position={[0, -.14, 0]}><capsuleGeometry args={[.055, .2, 6, 12]}/>{shirt}</Part>
        <group position={[0, -.29, 0]} rotation={[elbowX[i], 0, side * elbowZ[i]]}>
          <Part position={[0, -.12, 0]}><capsuleGeometry args={[.048, .19, 6, 12]}/>{skin}</Part>
          <Part position={[0, -.27, 0]}><sphereGeometry args={[.055, 12, 10]}/>{skin}</Part>
        </group>
      </group>; })}
      <group position={[0, .66, 0]} rotation={[headNod, 0, 0]}>
        <Part position={[0, .03, 0]}><cylinderGeometry args={[.05, .055, .1, 10]}/>{skin}</Part>
        <Part position={[0, .2, 0]}><sphereGeometry args={[.16, 24, 18]}/>{skin}</Part>
        {[-1, 1].map(side => <mesh key={side} position={[side * .055, .22, .145]}><sphereGeometry args={[.022, 10, 8]}/><meshStandardMaterial color="#1d2430"/></mesh>)}
        <mesh position={[0, .15, .15]} rotation={[0, 0, 0]}><boxGeometry args={[.07, .014, .01]}/><meshStandardMaterial color="#8a4b3c"/></mesh>
      </group>
    </group>
  </group>;
}

function Tree({node}) {
  const h = node.height ?? 3, w = node.width ?? h * .55, o = node.opacity ?? 1;
  return <group>
    <Part position={[0, h * .2, 0]}><cylinderGeometry args={[w * .08, w * .11, h * .4, 10]}/><Material color={node.accent ?? '#7a5436'} opacity={o}/></Part>
    <Part position={[0, h * .55, 0]}><coneGeometry args={[w / 2, h * .5, 12]}/><Material color={node.color ?? '#3f8f4e'} opacity={o} finish={node.finish}/></Part>
    <Part position={[0, h * .8, 0]}><coneGeometry args={[w * .36, h * .38, 12]}/><Material color={node.color ?? '#3f8f4e'} opacity={o} finish={node.finish}/></Part>
  </group>;
}
function House({node}) {
  const w = node.width ?? 3, h = node.height ?? 2.2, d = node.depth ?? w * .85, o = node.opacity ?? 1, roof = Math.max(w, d) * .5;
  return <group>
    <Part position={[0, h / 2, 0]}><boxGeometry args={[w, h, d]}/><Material color={node.color ?? '#f1e3c8'} opacity={o} finish={node.finish}/></Part>
    <Part position={[0, h + roof * .45, 0]} rotation={[0, Math.PI / 4, 0]} scale={[w / Math.SQRT2 / roof * 1.12, 1, d / Math.SQRT2 / roof * 1.12]}><coneGeometry args={[roof, roof * .9, 4]}/><Material color={node.accent ?? '#b5523b'} opacity={o}/></Part>
    <mesh position={[0, h * .25, d / 2 + .01]}><boxGeometry args={[w * .2, h * .5, .02]}/><meshStandardMaterial color="#5b3a29"/></mesh>
    {[-1, 1].map(side => <mesh key={side} position={[side * w * .3, h * .62, d / 2 + .01]}><boxGeometry args={[w * .18, h * .22, .02]}/><meshStandardMaterial color="#bfe0ef" emissive="#ffd98a" emissiveIntensity={.15}/></mesh>)}
  </group>;
}
function Lamp({node, p}) {
  const color = node.color ?? '#ffd27a';
  return <group>
    <pointLight color={color} intensity={p.intensity ?? 3} distance={14} decay={1.6}/>
    <mesh><sphereGeometry args={[(node.width ?? .2) / 2, 16, 12]}/><meshBasicMaterial color={color} transparent={p.opacity < 1} opacity={p.opacity}/></mesh>
  </group>;
}
function Shape({node, p, time}) {
  const w = node.width ?? 1, h = node.height ?? w, plane = node.kind === 'plane';
  const across = plane ? node.width ?? 20 : Math.max(w, node.depth ?? w) * Math.PI, along = plane ? node.depth ?? node.width ?? 20 : Math.max(h, node.height ?? 1);
  const map = useSurface(node.texture, across, along);
  // Water drifts slowly; the shift is derived from video time so preview and export match.
  if (map && node.texture === 'water') map.offset.set(time * .02, time * .013);
  const finish = node.finish ?? (node.texture === 'water' ? 'shiny' : undefined);
  const material = <Material color={node.color ?? (map ? '#ffffff' : '#e5745c')} opacity={p.opacity} finish={finish} map={map}/>;
  switch (node.kind) {
    case 'sphere': return <Part>{<sphereGeometry args={[w / 2, 32, 24]}/>}{material}</Part>;
    case 'cylinder': return <Part><cylinderGeometry args={[w / 2, w / 2, h, 32]}/>{material}</Part>;
    case 'cone': return <Part><coneGeometry args={[w / 2, h, 32]}/>{material}</Part>;
    case 'torus': return <Part><torusGeometry args={[w / 2 * .78, w / 2 * .22, 16, 48]}/>{material}</Part>;
    case 'plane': return <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[node.width ?? 20, node.depth ?? node.width ?? 20]}/>{material}</mesh>;
    default: return <Part>{<boxGeometry args={[w, node.height ?? 1, node.depth ?? w]}/>}{material}</Part>;
  }
}

/** Frame-driven camera: updated before Remotion advances the renderer, so preview and MP4 match. */
function CameraRig({scene, time}) {
  const {camera} = useThree(), view = cameraAt(scene, time);
  useLayoutEffect(() => {
    camera.position.set(...view.position); camera.fov = view.fov; camera.updateProjectionMatrix(); camera.lookAt(...view.target);
  });
  return null;
}
const PRESETS = {
  day: {sky: '#dcecff', ground: '#8a7a5c', hemi: 1.1, sun: '#fff1d6', sunIntensity: 2.6, sunAt: [7, 12, 6]},
  sunset: {sky: '#ffb38a', ground: '#3b2a4a', hemi: .75, sun: '#ff9257', sunIntensity: 2.4, sunAt: [-10, 3.5, 5]},
  night: {sky: '#2c3b5c', ground: '#0b0e16', hemi: .35, sun: '#a9c1ff', sunIntensity: .7, sunAt: [-5, 9, -4]},
  studio: {sky: '#ffffff', ground: '#8f8f8f', hemi: .8, sun: '#ffffff', sunIntensity: 2.2, sunAt: [5, 8, 7], fill: true}
};
function Lights({scene}) {
  if (!scene.lighting) return <><ambientLight intensity={1.3}/><directionalLight position={[4, 8, 6]} intensity={2}/></>;
  const preset = PRESETS[scene.lighting.preset], shadows = scene.lighting.shadows !== false, s = 16, sky = skyFor(scene);
  // With a sky the sun light comes from the visible sun; image-based light replaces part of the flat fill.
  const sunAt = sky && sky.elevation > 0 ? sunDirection(sky).multiplyScalar(30).toArray() : preset.sunAt, fill = scene.look ? .6 : 1;
  return <>
    <hemisphereLight args={[preset.sky, preset.ground, preset.hemi * fill]}/>
    <directionalLight position={sunAt} color={preset.sun} intensity={preset.sunIntensity} castShadow={shadows}
      shadow-mapSize={[2048, 2048]} shadow-bias={-.0004} shadow-normalBias={.02} shadow-radius={scene.look ? 5 : 1} shadow-blurSamples={12} shadow-camera-left={-s} shadow-camera-right={s} shadow-camera-top={s} shadow-camera-bottom={-s} shadow-camera-near={.5} shadow-camera-far={60}/>
    {preset.fill && <><directionalLight position={[-6, 3, 2]} intensity={.7}/><directionalLight position={[0, 5, -7]} intensity={1.1}/></>}
  </>;
}

/** Rotates a local direction about Y by a heading in degrees. */
const turn = (d, heading) => { const h = heading * RAD; return [d[0] * Math.cos(h) + d[2] * Math.sin(h), d[1], -d[0] * Math.sin(h) + d[2] * Math.cos(h)]; };
function FireGlow({node, p, time}) {
  const active = time >= (node.start ?? 0) && time <= (node.end ?? Infinity);
  if (node.effect !== 'fire' || !active) return null;
  const flicker = .85 + .15 * Math.sin(time * 23) * Math.sin(time * 7.3 + 1);
  return <pointLight position={[p.x, p.y + .4, p.z]} color="#ff8a3d" intensity={6 * flicker * (p.opacity ?? 1) * (node.scale ?? 1)} distance={14} decay={1.6}/>;
}
export function Scene3D({scene, modelUrl, width: cellWidth, height: cellHeight, atFrame}) {
  const current = useCurrentFrame(), config = useVideoConfig(), time = atFrame === undefined ? current / config.fps : atFrame / scene.fps, width = cellWidth ?? config.width, height = cellHeight ?? config.height;
  const start = cameraAt(scene, 0), shadows = !!scene.lighting && scene.lighting.shadows !== false;
  const look = scene.look, sky = skyFor(scene), look3d = useMemo(() => ({toon: look?.style === 'toon'}), [look?.style]);
  return <ThreeCanvas width={width} height={height} shadows={shadows ? {type: PCFShadowMap} : false} gl={{preserveDrawingBuffer: true}} camera={{position: start.position, fov: start.fov, near: .1, far: 600}}>
    <LookContext.Provider value={look3d}>
    {!sky && <color attach="background" args={[scene.background]}/>}
    {scene.lighting?.fog && <fog attach="fog" args={[fogColor(scene, sky), sky ? 22 : 14, sky ? 90 : 48]}/>}
    {look && <SkyAndEnvironment scene={scene} time={time}/>}
    {sky && scene.lighting.preset === 'night' && (look.clouds ?? 0) < 8 && <Stars time={time}/>}
    <Lights scene={scene}/>
    <CameraRig scene={scene} time={time}/>
    {scene.nodes.map(node => {
      const p = worldPose(scene, node, time);
      if (node.kind === 'effect') {
        const direction = turn(node.direction ?? (node.effect === 'splash' || node.effect === 'fire' || node.effect === 'smoke' || node.effect === 'sparkles' ? [0, 1, 0] : [0, -1, 0]), node.attachTo ? p.heading : p.rotation);
        return <React.Fragment key={node.id}><Effect3D node={node} origin={[p.x, p.y, p.z]} direction={direction} time={time} opacity={p.opacity}/><FireGlow node={node} p={p} time={time}/></React.Fragment>;
      }
      return <group key={node.id} position={[p.x, p.y, p.z]} rotation={[p.rotationX * RAD, p.heading * RAD, p.rotationZ * RAD]} scale={p.scale}>
        {node.kind === 'model' ? <Model3D node={node} time={time} opacity={p.opacity} modelUrl={modelUrl}/> : node.kind === 'character' ? <Figure node={p} time={time}/> : node.kind === 'tree' ? <Tree node={p}/> : node.kind === 'house' ? <House node={p}/> : node.kind === 'light' ? <Lamp node={node} p={p}/> : <Shape node={node} p={p} time={time}/>}
      </group>;
    })}
    {needsPostFX(scene) && <PostFX scene={scene} time={time}/>}
    </LookContext.Provider>
  </ThreeCanvas>;
}
