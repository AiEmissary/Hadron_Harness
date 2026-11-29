export function validateScene(input: unknown): unknown;
export function editScene(scene: unknown, changes: unknown): unknown;
export function sampleTrack(keys: Array<{at:number;value:number;ease?:string}>, time:number): number;
export function pose(node: Record<string,unknown>, time:number): Record<string,unknown>;
export function walkPhase(node: Record<string,unknown>, time:number): {swing:number;bob:number};
export const MAX_SCENE_BYTES: number;
