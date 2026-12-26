# Quoridor

A configurable version of the board game Quoridor. Two or four players race their pawns to the
opposite side of the board and place walls to slow each other down. The size of the board, the
number of walls, and their length can all be changed.

The exact rules are in [docs/rules.md](docs/rules.md).

## Requirements

* Python 3.12 or newer
* [uv](https://docs.astral.sh/uv/)
* [Rust](https://rustup.rs/) 1.90 or newer, to build the game engine
* [Node.js](https://nodejs.org/) 22 or newer and [pnpm](https://pnpm.io/), to build the page
* [just](https://just.systems/), to run the development commands

## Installation

```bash
uv sync
pnpm --dir web install
pnpm --dir web build
```

The first command also builds the game engine. The last one builds the page.

## Playing

```bash
uv run quoridor play
```

Open <http://127.0.0.1:8765> in a browser. You can play against the computer, play with another
person on the same screen, or move both sides freely while the engine shows the best moves.

* **Move your pawn** by clicking one of the marked squares.
* **Place a wall** by clicking between the squares. On a touch screen, tap once to mark the wall
  and press **Place** to confirm.
* **Type a move** in the field below the game history, such as `e5` for the pawn or `c4h` for a wall.
* **Ask for a hint** with the light bulb. Each press tells a little more.
* **Try another move** by stepping back and playing it. The first line of play stays in the history.

The game is saved in the browser and is still there after a reload.

## Training

The computer opponent can learn the game by playing against itself. See [docs/training.md](docs/training.md).

## Development

The state of the project, the reasons behind it, and the plan are in [docs/handover.md](docs/handover.md).

Set up the development tools and the Git hooks:

```bash
just install
```

Format the code, then run the checks and the tests:

```bash
just format
just check
```

Work on the page with live reloading while `uv run quoridor play` is running:

```bash
just develop-page
```

Check the page and test it in Chrome:

```bash
just check-page
```

Run `just` to see every available command.

## Credits

The page uses the [B612](https://b612-font.com/) typeface, licensed under the SIL Open Font License 1.1.
The font files and the license are bundled with the page, so it looks the same on every computer
and works offline.
