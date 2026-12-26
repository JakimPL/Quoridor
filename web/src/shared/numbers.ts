export function clamp(value: number, lowest: number, highest: number): number {
  return Math.max(lowest, Math.min(highest, value));
}

export function toPercent(share: number): number {
  return Math.round(share * 100);
}

export function splitPercent(firstShare: number): readonly [number, number] {
  const first = toPercent(firstShare);
  return [first, 100 - first];
}

export function blend(lowest: number, highest: number, share: number): number {
  return lowest + (highest - lowest) * share;
}
