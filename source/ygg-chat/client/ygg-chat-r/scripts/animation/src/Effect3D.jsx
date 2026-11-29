import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {useThree} from '@react-three/fiber';
import {AdditiveBlending, BufferAttribute, BufferGeometry, Color, NormalBlending} from 'three';

/** Rain is drawn as short falling streaks rather than round points. */
function Rain({node, origin, time, opacity, count, speed, width, height}) {
  const geometry = useMemo(() => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(count * 6), 3)); return g; }, [count]);
  const active = time >= (node.start ?? 0) && time <= (node.end ?? Infinity);
  useLayoutEffect(() => {
    const pos = geometry.attributes.position.array, streak = Math.min(.6, speed * .04);
    for (let i = 0; i < count; i++) {
      const phase = ((time * speed / height) + hash(i, 1)) % 1, x = origin[0] + (hash(i, 2) - .5) * width, z = origin[2] + (hash(i, 3) - .5) * width, y = origin[1] + height * (1 - phase);
      pos.set([x, y, z, x - .03, y + streak, z], i * 6);
    }
    geometry.attributes.position.needsUpdate = true;
  });
  return <lineSegments geometry={geometry} frustumCulled={false} visible={active}><lineBasicMaterial color={node.color ?? '#c9d9ea'} transparent opacity={.55 * opacity} depthWrite={false}/></lineSegments>;
}

/** Deterministic particle look-up: every value derives from particle index and emission cycle, never Math.random(). */
function hash(a, b, c = 0) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
// life: seconds a particle lives; rise: buoyancy (+) or gravity (-); size in metres.
const STYLES = {
  fire: {count: 220, life: .9, speed: 1.2, spread: .35, size: .45, rise: 1.6, blend: 'add', colors: ['#fff3b0', '#ffb347', '#ff5a1f', '#7a1d0b']},
  smoke: {count: 70, life: 3.2, speed: .8, spread: .18, size: .55, rise: .3, blend: 'normal', colors: ['#9a9a9a', '#7a7a7a', '#5e5e5e', '#4a4a4a'], alpha: .28, grow: 2.4},
  sparkles: {count: 160, life: 1.4, speed: .4, spread: 1, size: .14, rise: .2, blend: 'add', colors: ['#fff7c2', '#ffe066', '#ffd23f', '#ffffff'], twinkle: true},
  splash: {count: 160, life: .9, speed: 3.2, spread: .55, size: .12, rise: -9, blend: 'normal', colors: ['#e8f6ff', '#9fd6ff', '#5bb5f0', '#3a92d6'], alpha: .85},
  snow: {count: 900, life: 0, speed: 1, size: .07, blend: 'normal', colors: ['#ffffff'], alpha: .95},
  rain: {count: 1200, life: 0, speed: 11, size: .025, blend: 'normal', colors: ['#c9d9ea'], alpha: .55}
};
const vertex = `attribute float aSize; attribute float aAlpha; attribute vec3 aTint; varying float vAlpha; varying vec3 vTint; uniform float uScale;
void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = aSize * uScale / max(0.1,-mv.z); gl_Position = projectionMatrix * mv; vAlpha = aAlpha; vTint = aTint; }`;
const fragment = `varying float vAlpha; varying vec3 vTint;
void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard; float soft = 1.0 - smoothstep(0.0, 0.5, d); soft *= soft; gl_FragColor = vec4(vTint, vAlpha * soft);
#include <colorspace_fragment>
}`;

function mixColors(list, u) {
  const scaled = Math.min(.999, Math.max(0, u)) * (list.length - 1), i = Math.floor(scaled), f = scaled - i;
  const a = new Color(list[i]), b = new Color(list[Math.min(list.length - 1, i + 1)]);
  return a.lerp(b, f);
}
/** World-space emitter: origin [x,y,z], unit direction already rotated by any parent heading. */
export function Effect3D(props) {
  const {node} = props, style = STYLES[node.effect];
  const count = node.count ?? style.count, speed = node.speed ?? style.speed, width = node.width ?? (style.life ? 1 : 20), height = node.height ?? 12;
  return node.effect === 'rain' ? <Rain {...props} count={count} speed={speed} width={width} height={height}/> : <Particles {...props} count={count} speed={speed} width={width} height={height}/>;
}
function Particles({node, origin, direction, time, opacity, count, speed, width, height}) {
  const style = STYLES[node.effect];
  const start = node.start ?? 0, end = node.end ?? Infinity, falls = !style.life;
  const {camera, size} = useThree();
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('aTint', new BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('aSize', new BufferAttribute(new Float32Array(count), 1));
    g.setAttribute('aAlpha', new BufferAttribute(new Float32Array(count), 1));
    return g;
  }, [count]);
  const uniforms = useMemo(() => ({uScale: {value: 1}}), []), material = useRef(null);
  useLayoutEffect(() => {
    // Set on the live material: the renderer may hold a copy of the uniforms object passed as a prop.
    const scale = size.height / (2 * Math.tan((camera.fov ?? 40) * Math.PI / 360));
    uniforms.uScale.value = scale; if (material.current) material.current.uniforms.uScale.value = scale;
    const pos = geometry.attributes.position.array, tint = geometry.attributes.aTint.array, sz = geometry.attributes.aSize.array, al = geometry.attributes.aAlpha.array;
    const dir = direction ?? [0, 1, 0], len = Math.hypot(...dir) || 1, d = dir.map(n => n / len);
    // Two axes perpendicular to the emission direction for the spread cone.
    const ref = Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
    const u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]], ul = Math.hypot(...u); u.forEach((n, i) => u[i] = n / ul);
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    for (let i = 0; i < count; i++) {
      let x, y, z, a = 0, s = style.size, color;
      if (falls) {
        // Rain and snow fill a box of width × height above the origin; each flake wraps around continuously.
        const fall = height / speed, phase = ((time / fall) + hash(i, 1)) % 1;
        x = origin[0] + (hash(i, 2) - .5) * width; z = origin[2] + (hash(i, 3) - .5) * width; y = origin[1] + height * (1 - phase);
        if (node.effect === 'snow') { x += Math.sin(time * 1.3 + i) * .25; z += Math.cos(time * 1.1 + i * .7) * .25; }
        a = time >= start && time <= end ? style.alpha : 0; color = new Color(node.color ?? style.colors[0]);
        if (node.effect === 'rain') s = style.size * 3;
      } else {
        // Continuous emitter: particle i is re-born every `life` seconds with fresh random values per cycle.
        const life = style.life, phase = (time - start) / life + i / count, cycle = Math.floor(phase), age = (phase - cycle) * life, born = time - age;
        if (time < start || born < start || born > end) { a = 0; x = y = z = 0; }
        else {
          const r1 = hash(i, cycle, 7), r2 = hash(i, cycle, 11), r3 = hash(i, cycle, 13), r4 = hash(i, cycle, 17);
          const angle = r1 * Math.PI * 2, radial = Math.sqrt(r2) * style.spread, vel = speed * (.6 + .8 * r3);
          const vx = (d[0] + (u[0] * Math.cos(angle) + v[0] * Math.sin(angle)) * radial) * vel;
          const vy = (d[1] + (u[1] * Math.cos(angle) + v[1] * Math.sin(angle)) * radial) * vel;
          const vz = (d[2] + (u[2] * Math.cos(angle) + v[2] * Math.sin(angle)) * radial) * vel;
          const jitter = node.effect === 'sparkles' ? width : width * .25;
          x = origin[0] + (hash(i, cycle, 19) - .5) * jitter + vx * age;
          y = origin[1] + (node.effect === 'sparkles' ? (hash(i, cycle, 23) - .2) * jitter : 0) + vy * age + .5 * style.rise * age * age;
          z = origin[2] + (hash(i, cycle, 29) - .5) * jitter + vz * age;
          const k = age / life;
          a = (style.alpha ?? 1) * Math.min(1, k * 8) * (1 - k);
          if (style.twinkle) a *= .5 + .5 * Math.sin(time * 18 + i * 3.1);
          s = style.size * (1 + (style.grow ?? 0) * k) * (node.effect === 'fire' ? 1 - .6 * k : 1) * (.7 + .6 * r4);
          color = node.color && node.effect !== 'fire' ? new Color(node.color) : mixColors(style.colors, k);
        }
      }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      if (color) { tint[i * 3] = color.r; tint[i * 3 + 1] = color.g; tint[i * 3 + 2] = color.b; }
      sz[i] = s * (node.scale ?? 1); al[i] = a * opacity;
    }
    for (const name of ['position', 'aTint', 'aSize', 'aAlpha']) geometry.attributes[name].needsUpdate = true;
  });
  return <points geometry={geometry} frustumCulled={false} renderOrder={2}>
    <shaderMaterial ref={material} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthWrite={false} blending={style.blend === 'add' ? AdditiveBlending : NormalBlending}/>
  </points>;
}
