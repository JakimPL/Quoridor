# Quoridor

A configurable version of the board game Quoridor. Two or four players race their pawns to the
opposite side of the board and place walls to slow each other down. The size of the board, the
number of walls, and their length can all be changed.

The exact rules are in [docs/rules.md](docs/rules.md).

## Requirements

* Python 3.12 or newer
* [uv](https://docs.astral.sh/uv/)
* [Rust](https://rustup.rs/) 1.90 or newer, to build the game engine
* [just](https://just.systems/), to run the development commands

## Installation

```bash
uv sync
```

This also builds the game engine.

## Usage

```bash
uv run quoridor --help
```

## Development

Set up the development tools and the Git hooks:

```bash
just install
```

Format the code, then run the checks and the tests:

```bash
just format
just check
```

Run `just` to see every available command.
