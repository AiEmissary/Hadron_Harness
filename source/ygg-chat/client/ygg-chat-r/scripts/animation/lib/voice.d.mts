export interface VoiceInfo {sampleRate:number;frames:number;seconds:number}
export const MAX_VOICE_BYTES:number;
export function inspectVoice(bytes:Uint8Array):VoiceInfo;
export function encodeVoice(chunks:Float32Array[],sampleRate:number):Uint8Array;
export function animationTiming(scene:unknown):string;
