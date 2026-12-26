import type { PerPlayer } from "@/game/player";
import {
  decodeField,
  decodeFlag,
  decodeList,
  decodeNumber,
  decodePair,
  decodeText,
  type Decoder,
} from "@/shared/decoding";

export interface EngineLine {
  readonly moves: readonly string[];
  readonly chanceToWin: number;
  readonly shareOfAttention: number;
}

export interface EngineReport {
  readonly simulations: number;
  readonly chances: PerPlayer<number>;
  readonly lines: readonly EngineLine[];
  readonly isFinal: boolean;
}

export const decodeReport: Decoder<EngineReport> = (input) => ({
  simulations: decodeField(input, "simulations", decodeNumber),
  chances: decodeField(input, "chances", decodePair(decodeNumber, decodeNumber)),
  lines: decodeField(input, "lines", decodeList(decodeLine)),
  isFinal: decodeField(input, "is_final", decodeFlag),
});

const decodeLine: Decoder<EngineLine> = (input) => ({
  moves: decodeField(input, "moves", decodeList(decodeText)),
  chanceToWin: decodeField(input, "chance_to_win", decodeNumber),
  shareOfAttention: decodeField(input, "share_of_attention", decodeNumber),
});

export function deeperReport(known: EngineReport | undefined, fresh: EngineReport): EngineReport {
  return known !== undefined && known.simulations > fresh.simulations ? known : fresh;
}

export function relativeAttention(line: EngineLine, lines: readonly EngineLine[]): number {
  const highest = Math.max(...lines.map((other) => other.shareOfAttention));
  return highest > 0 ? line.shareOfAttention / highest : 0;
}
