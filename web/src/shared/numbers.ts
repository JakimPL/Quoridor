export function clamp(value: number, lowest: number, highest: number): number {
  return Math.max(lowest, Math.min(highest, value));
}

export function toPercent(share: number): number {
  return Math.round(share * 100);
}
