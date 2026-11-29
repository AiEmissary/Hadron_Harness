import React, {useLayoutEffect, useMemo} from 'react';
import {useLoader} from '@react-three/fiber';
import {AnimationMixer, Box3, DoubleSide, LoopOnce, LoopRepeat, MeshToonMaterial, Vector3} from 'three';
import {useLook, toonGradient} from './Look3D.jsx';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone as cloneSkinned} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {MODELS, ONE_SHOT, modelClips} from '../lib/scene.mjs';

/** Normalises a model so its longest side matches the catalogue size, centred on x/z and standing on y = 0. */
function useFitted(gltf, size, toon) {
  return useMemo(() => {
    const object = cloneSkinned(gltf.scene);
    object.updateMatrixWorld(true);
    const box = new Box3().setFromObject(object), dims = box.getSize(new Vector3()), longest = Math.max(dims.x, dims.y, dims.z) || 1;
    const scale = size / longest, centre = box.getCenter(new Vector3());
    object.traverse(child => {
      if (!child.isMesh) return;
      child.castShadow = true; child.receiveShadow = true; child.frustumCulled = false;
      const own = m => {
        const copy = m.clone();
        // Poly Pizza exports set metalness 0.4, which turns flat colours murky without an environment map.
        if ('metalness' in copy) { copy.metalness = 0; copy.roughness = Math.max(copy.roughness ?? 1, .6); }
        // Foliage is drawn as alpha-blended cards; cut-out rendering avoids sorting holes and shows both faces.
        if (copy.transparent && copy.map) { copy.transparent = false; copy.alphaTest = .45; copy.side = DoubleSide; copy.depthWrite = true; }
        copy.userData.baseTransparent = copy.transparent;
        if (!toon) return copy;
        const cartoon = new MeshToonMaterial({color: copy.color, map: copy.map, gradientMap: toonGradient(), transparent: copy.transparent, alphaTest: copy.alphaTest, side: copy.side});
        cartoon.userData.baseTransparent = copy.transparent;
        return cartoon;
      };
      child.material = Array.isArray(child.material) ? child.material.map(own) : own(child.material);
    });
    return {object, scale, offset: [-centre.x * scale, -box.min.y * scale, -centre.z * scale]};
  }, [gltf, size, toon]);
}

/** modelUrl maps a catalogue file name to a URL; it comes from the trusted host page, never from scene data. */
export function Model3D({node, time, opacity, modelUrl}) {
  const entry = MODELS[node.model], url = modelUrl(entry.file);
  const {toon} = useLook(), gltf = useLoader(GLTFLoader, url), {object, scale, offset} = useFitted(gltf, entry.size, toon);
  const mixer = useMemo(() => new AnimationMixer(object), [object]);
  useLayoutEffect(() => {
    mixer.stopAllAction();
    for (const clip of modelClips(node, time)) {
      const source = gltf.animations.find(a => a.name === entry.actions[clip.action]);
      if (!source) continue;
      const action = mixer.clipAction(source), once = ONE_SHOT.has(clip.action);
      action.reset(); action.setLoop(once ? LoopOnce : LoopRepeat, Infinity); action.clampWhenFinished = once;
      action.play(); action.setEffectiveWeight(clip.weight);
      const t = Math.max(0, clip.time);
      action.time = once ? Math.min(t, source.duration - 1e-4) : t % source.duration;
    }
    mixer.update(0);
    object.traverse(child => {
      if (!child.isMesh) return;
      for (const material of [child.material].flat()) { material.transparent = material.userData.baseTransparent || opacity < 1; material.opacity = opacity; }
    });
  });
  // Some catalogue models were authored facing -Z; turn corrects them so every model faces +Z at rotation 0.
  return <group rotation={[0, (entry.turn ?? 0) * Math.PI / 180, 0]}><group position={offset} scale={scale}><primitive object={object}/></group></group>;
}
