import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {pose, walkPhase} from '../lib/scene.mjs';

function Character({node, time}) {
  const {swing, bob} = walkPhase(node, time), s = swing * 22;
  return <g transform={`translate(0 ${-bob})`} fill="none" stroke={node.color ?? '#243549'} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
    <circle cy="-114" r="17" fill="#fff8ed"/>
    <path d="M0 -96 L0 -46"/>
    <path d={`M0 -83 L${-15 - s * .6} -63 L${-8 - s} -44 M0 -83 L${15 + s * .6} -64 L${8 + s} -45`}/>
    <path d={`M0 -46 L${-9 + s * .55} -23 L${-12 + s} 0 L${-3 + s} 0 M0 -46 L${9 - s * .55} -23 L${12 - s} 0 L${21 - s} 0`}/>
    <circle cx="7" cy="-117" r="2" fill={node.color ?? '#243549'} stroke="none"/>
  </g>;
}
function Shop({node}) {
  const w = node.width ?? 180, h = node.height ?? 175;
  return <g>
    <rect width={w} height={h} rx="6" fill={node.color ?? '#fff0d4'}/>
    <rect x="-5" y="-8" width={w + 10} height="35" rx="5" fill={node.accent ?? '#e5745c'}/>
    <text x={w / 2} y="16" textAnchor="middle" fontSize="19" fontWeight="700" fill="#ffffff">{node.label ?? 'SHOP'}</text>
    <rect x="16" y="48" width={w * .43} height="72" rx="3" fill="#badce5" stroke="#ffffff" strokeWidth="5"/>
    <path d={`M18 91 h${w * .41} M${16 + w * .215} 49 v69`} stroke="#ffffff" strokeWidth="3"/>
    <rect x={w - 61} y="48" width="43" height={h - 48} rx="2" fill="#728c9b"/>
    <rect x={w - 55} y="56" width="31" height="49" rx="2" fill="#cde6eb"/>
    <circle cx={w - 25} cy="119" r="3" fill="#ffe9b1"/>
  </g>;
}
export function Scene2D({scene, atFrame}) {
  const current = useCurrentFrame(), {fps} = useVideoConfig(), time = (atFrame ?? current) / (atFrame === undefined ? fps : scene.fps);
  return <AbsoluteFill style={{backgroundColor: scene.background}}><svg viewBox={`0 0 ${scene.width} ${scene.height}`} width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style={{fontFamily: 'Arial, sans-serif'}}>
    {scene.nodes.map(node => {
      const p = pose(node, time), content = node.kind === 'character' ? <Character node={node} time={time}/> : node.kind === 'shop' ? <Shop node={node}/> : node.kind === 'circle' ? <circle r={(node.width ?? 60) / 2} fill={node.color ?? '#e5745c'}/> : node.kind === 'text' ? <text fontSize={node.height ?? 28} fill={node.color ?? '#243549'}>{node.label}</text> : <rect width={node.width ?? 100} height={node.height ?? 100} rx="3" fill={node.color ?? '#e5745c'}/>;
      return <g key={node.id} opacity={p.opacity} transform={`translate(${p.x} ${p.y}) rotate(${p.rotation}) scale(${p.scale})`}>{content}</g>;
    })}
  </svg></AbsoluteFill>;
}
