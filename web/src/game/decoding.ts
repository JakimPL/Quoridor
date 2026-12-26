import { parseMove } from "@/game/notation";
import { FIRST_PLAYER, SECOND_PLAYER, type Player } from "@/game/player";
import { decodeOneOf, decodeText, DecodingError, type Decoder } from "@/shared/decoding";

export const decodePlayer: Decoder<Player> = decodeOneOf<Player>(FIRST_PLAYER, SECOND_PLAYER);

export const decodeMove: Decoder<string> = (input) => {
  const notation = decodeText(input);
  if (parseMove(notation) === null) throw new DecodingError(`expected a move, got ${notation}`);
  return notation;
};
