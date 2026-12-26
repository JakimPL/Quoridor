import { decodePlayer } from "@/game/decoding";
import { readSquare, readWall } from "@/game/notation";
import type { Outcome, PlayerStatus, Position, Refusal } from "@/game/position";
import {
  decodeField,
  decodeList,
  decodeNumber,
  decodeOneOf,
  decodePair,
  decodeText,
  type Decoder,
} from "@/shared/decoding";

export const decodePosition: Decoder<Position> = (input) => ({
  players: decodeField(input, "players", decodePair(decodePlayerStatus, decodePlayerStatus)),
  walls: decodeField(input, "walls", decodeList(decodeText)).map(readWall),
  sideToMove: decodeField(input, "side_to_move", decodePlayer),
  outcome: decodeField(input, "outcome", decodeOutcome),
  legalMoves: new Set(decodeField(input, "legal_moves", decodeList(decodeText))),
  refusedWalls: new Map(decodeField(input, "refused_walls", decodeList(decodeRefusedWall))),
});

const decodePlayerStatus: Decoder<PlayerStatus> = (input) => ({
  pawn: readSquare(decodeField(input, "pawn", decodeText)),
  wallsLeft: decodeField(input, "walls_left", decodeNumber),
  stepsToGoal: decodeField(input, "steps_to_goal", decodeNumber),
  route: decodeField(input, "route", decodeList(decodeText)).map(readSquare),
});

const decodeOutcome: Decoder<Outcome> = (input) => {
  const decodeName = decodeOneOf("ongoing", "won", "drawn_by_repetition", "drawn_by_move_limit");
  switch (decodeField(input, "name", decodeName)) {
    case "ongoing":
      return { kind: "ongoing" };
    case "won":
      return { kind: "won", winner: decodeField(input, "winner", decodePlayer) };
    case "drawn_by_repetition":
      return { kind: "drawn", reason: "repetition" };
    case "drawn_by_move_limit":
      return { kind: "drawn", reason: "move-limit" };
  }
};

const decodeRefusedWall: Decoder<readonly [string, Refusal]> = (input) => [
  decodeField(input, "wall", decodeText),
  decodeRefusal(input),
];

const decodeRefusal: Decoder<Refusal> = (input) => {
  switch (decodeField(input, "reason", decodeOneOf("no_walls_left", "overlaps", "crosses", "closes_route"))) {
    case "no_walls_left":
      return { reason: "no-walls-left" };
    case "overlaps":
      return { reason: "overlaps" };
    case "crosses":
      return { reason: "crosses" };
    case "closes_route":
      return { reason: "closes-route", player: decodeField(input, "player", decodePlayer) };
  }
};
