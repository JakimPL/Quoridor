import type { DecidedOutcome, DrawReason, Refusal, RefusedVerdict } from "@/game/position";
import type { PerPlayer, Player } from "@/game/player";

const PLAYER_NAMES: PerPlayer<string> = ["Yellow", "Violet"];
const STRENGTH_NAMES: ReadonlyMap<string, string> = new Map([
  ["easy", "Easy"],
  ["medium", "Medium"],
  ["strong", "Strong"],
]);

const DRAWS: Readonly<Record<DrawReason, string>> = {
  repetition: "Draw: the same position came up too often",
  "move-limit": "Draw: out of moves",
};

export const messages = {
  brand: "Quoridor",
  playerName,
  strengthName: (strength: string): string => STRENGTH_NAMES.get(strength) ?? strength,

  newGame: "New game",
  settings: "Settings",
  close: "Close",

  history: "Game history",
  historyStart: "Go to the start",
  historyBack: "One move back",
  historyForward: "One move forward",
  historyEnd: "Go to the last move",
  historyStartHint: "Start (↑)",
  historyBackHint: "Back (←)",
  historyForwardHint: "Forward (→)",
  historyEndHint: "End (↓)",
  stepping: "Step through the game",
  sideLine: "Another way to play",
  evaluationGraph: "Chance to win after each move",

  typeMove: "Type a move, such as e5 or c4h",
  typeMoveHint: "Type a move and press Enter (/)",
  typeMoveExample: "e5 · c4h",

  board: "Board",
  boardDescription: (width: number, height: number, pawns: PerPlayer<string>, walls: readonly string[]): string =>
    `Board ${width} by ${height}. ${PLAYER_NAMES[0]} pawn on ${pawns[0]}, ${PLAYER_NAMES[1]} pawn on ${pawns[1]}. ` +
    `Walls: ${walls.length === 0 ? "none" : walls.join(", ")}.`,

  you: "You",
  computer: "Computer",
  numberedPlayer: (player: Player): string => `Player ${player + 1}`,
  wallsLeft: (count: number): string => `${count} ${count === 1 ? "wall" : "walls"} left`,
  stepsToGoal: "Fewest steps to the goal",
  chanceToWin: "Chance to win",
  playerSummary: (player: Player, role: string | null, wallsLeft: number, isToMove: boolean): string =>
    `${playerName(player)}${role === null ? "" : `, ${role}`}. ${messages.wallsLeft(wallsLeft)}.` +
    (isToMove ? " Their turn." : ""),
  playerProspects: (steps: number, percent: number | null): string =>
    ` ${steps} steps to the goal.` + (percent === null ? "" : ` ${percent} percent chance to win.`),
  gauge: (percents: PerPlayer<number>): string =>
    `Chance to win: ${PLAYER_NAMES[0]} ${percents[0]} percent, ${PLAYER_NAMES[1]} ${percents[1]} percent`,

  turnOf: (player: Player): string => `${playerName(player)} to move`,
  computerThinks: (player: Player): string => `${playerName(player)} is thinking`,

  engine: "Engine",
  engineSwitchHint: "Show or hide everything the engine knows (H)",
  routes: "Show the shortest route of each side",
  bestMoves: "Best moves",
  bestMove: (rank: number, move: string, percent: number): string =>
    `Best move ${rank}: ${move}, ${percent} percent chance to win. Press to play it.`,
  continuationMove: (move: string, movesAhead: number): string => `Go ${movesAhead} moves ahead, to ${move}`,
  positionsStudied: "Positions studied so far",

  hint: "Hint for this move",
  takeBack: "Take back the last move",
  flip: "Turn the board around",
  flipHint: "Turn the board around (F)",
  hintKind: { wall: "Place a wall", pawn: "Move your pawn" },
  hintArea: "Wall, in this area",
  hintMove: { wall: (move: string): string => `Wall ${move}`, pawn: (move: string): string => `Pawn to ${move}` },

  turnWall: "Turn",
  cancelWall: "Cancel",
  placeWall: "Place",
  playAgain: "Play again",

  refusal: refusalMessage,
  gameIsOver: "The game is over.",
  waitForComputer: "Wait for the computer.",
  computerMovesHere: "The computer moves here. Step forward to go on.",
  gameCannotContinue: "This game can't go on. Start a new one.",
  connectionLost: "Connection lost. Trying again…",

  result: resultMessage,
  gameLength: (rounds: number): string => `${rounds} ${rounds === 1 ? "move" : "moves"}`,

  setup: {
    opponent: "How do you want to play?",
    opponents: {
      computer: { name: "Play the computer", detail: "Hints when you ask." },
      "shared-screen": { name: "Two players", detail: "Take turns on this screen." },
      analysis: { name: "Analyze freely", detail: "Move both sides with the engine on." },
    },
    side: "You play",
    sides: {
      first: { name: PLAYER_NAMES[0], detail: "Moves first" },
      second: { name: PLAYER_NAMES[1], detail: "Moves second" },
      random: { name: "Surprise me", detail: "Either side" },
    },
    strength: "Strength",
    turnBoard: "Turn the board to face whoever moves next",
    board: "Board",
    presets: {
      standard: "Standard",
      small: "Small",
      large: "Large",
    },
    boardSize: (width: number, height: number): string => `${width} × ${height}`,
    fields: {
      width: "Squares across",
      height: "Squares up",
      wallsPerPlayer: "Walls each",
      wallLength: "Wall length",
      repetitionLimit: "Repeats for a draw",
      moveLimit: "Moves for a draw",
    },
    noLimit: "No limit",
    problems: {
      width: "The board must be 2 to 26 squares across.",
      height: "The board must be at least 3 squares up.",
      squares: "The board can have at most 128 squares.",
      wallsPerPlayer: "Each player can have 0 to 255 walls.",
      wallLength: "A wall must fit along the shorter side of the board.",
      repetitionLimit: "A position must be able to repeat 2 to 255 times.",
      moveLimit: "The number of moves must be 1 to 65535.",
    },
    cancel: "Cancel",
    start: "Start game",
  },

  preferences: {
    board: "Board",
    confirmsWalls: "Confirm each wall before placing",
    showsTargets: "Mark where the pawn can go",
    showsNames: "Show square names",
    turnsBoard: "Turn the board each move (two players)",
    keyboard: "Keyboard",
    shortcuts: [
      { keys: ["←", "→"], action: "Step back and forward" },
      { keys: ["↑", "↓"], action: "Jump to the start or end" },
      { keys: ["H"], action: "Engine on or off" },
      { keys: ["F"], action: "Turn the board around" },
      { keys: ["/"], action: "Type a move" },
      { keys: ["Enter", "Esc"], action: "Place or cancel a marked wall" },
    ],
  },
} as const;

function playerName(player: Player): string {
  return PLAYER_NAMES[player];
}

function resultMessage(outcome: DecidedOutcome, humanSide: Player | null): string {
  if (outcome.kind === "drawn") return DRAWS[outcome.reason];
  if (humanSide === null) return `${playerName(outcome.winner)} wins`;
  return outcome.winner === humanSide ? "You win" : "The computer wins";
}

function refusalMessage(verdict: RefusedVerdict): string {
  switch (verdict.kind) {
    case "refused-wall":
      return wallRefusalMessage(verdict.refusal);
    case "off-board-wall":
      return "That wall would stick out of the board.";
    case "unreachable-square":
      return "The pawn can't move there.";
    case "unreadable":
      return "That isn't a move. Try a square like e5, or a wall like c4h.";
  }
}

function wallRefusalMessage(refusal: Refusal): string {
  switch (refusal.reason) {
    case "no-walls-left":
      return "No walls left.";
    case "overlaps":
      return "Walls can't overlap.";
    case "crosses":
      return "Walls can't cross.";
    case "closes-route":
      return `This would leave ${playerName(refusal.player)} with no way to reach the goal.`;
  }
}
