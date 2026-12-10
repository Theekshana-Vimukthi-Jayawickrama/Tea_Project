export function stagePosition(progress: number, numberOfScenes: number) {
  return Math.min(numberOfScenes - 1, Math.max(0, progress) * (numberOfScenes - .35));
}

export function stageProgress(scene: number, numberOfScenes: number) {
  return scene / (numberOfScenes - .35);
}

export function smoothBlend(value: number) {
  const normalized = Math.min(1, Math.max(0, value));
  return normalized * normalized * (3 - 2 * normalized);
}

export function frameBlend(position: number, reduced: boolean) {
  return reduced ? 0 : smoothBlend((position - Math.floor(position) - .62) / .38);
}
