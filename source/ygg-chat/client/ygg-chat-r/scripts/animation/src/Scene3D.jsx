import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {pose, walkPhase} from '../lib/scene.mjs';
function Figure({node, time}) {
  const {swing} = walkPhase(node, time);
  const material = <meshStandardMaterial color={node.color ?? '#2768db'} transparent opacity={node.opacity ?? 1}/>;
  return <group>
    <mesh position={[0, 1.75, 0]}><sphereGeometry args={[.19, 20, 16]}/>{material}</mesh>
    <mesh position={[0, 1.18, 0]}><capsuleGeometry args={[.13, .65, 8, 16]}/>{material}</mesh>
    {[-1, 1].map(side => <React.Fragment key={side}>
      <group position={[side * .23, 1.48, 0]} rotation={[side * swing * .6, 0, side * .12]}><mesh position={[0, -.32, 0]}><capsuleGeometry args={[.055, .54, 6, 12]}/>{material}</mesh></group>
      <group position={[side * .1, .85, 0]} rotation={[-side * swing * .6, 0, 0]}><mesh position={[0, -.38, 0]}><capsuleGeometry args={[.065, .65, 6, 12]}/>{material}</mesh></group>
    </React.Fragment>)}
  </group>;
}
export function Scene3D({scene}) {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig(), time = frame / fps;
  const camera = scene.camera ?? {position: [6, 4, 8], target: [0, 1, 0]};
  return <ThreeCanvas width={width} height={height} camera={{position: camera.position, fov: 40}} onCreated={({camera: c}) => c.lookAt(...camera.target)}>
    <color attach="background" args={[scene.background]}/><ambientLight intensity={1.3}/><directionalLight position={[4, 8, 6]} intensity={2}/>
    {scene.nodes.map(node => {const p = pose(node, time); return <group key={node.id} position={[p.x, p.y, p.z]} rotation={[0, p.rotation * Math.PI / 180, 0]} scale={p.scale}>
      {node.kind === 'character' ? <Figure node={p} time={time}/> : <mesh>
        {node.kind === 'sphere' ? <sphereGeometry args={[(node.width ?? 1) / 2, 32, 24]}/> : <boxGeometry args={[node.width ?? 1, node.height ?? 1, node.width ?? 1]}/>}
        <meshStandardMaterial color={node.color ?? '#e5745c'} transparent opacity={p.opacity}/>
      </mesh>}
    </group>;})}
  </ThreeCanvas>;
}
