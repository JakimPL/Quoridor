# Quoridor

## Requirements

* Python 3.12 or newer
* [uv](https://docs.astral.sh/uv/)
* [just](https://just.systems/), to run the development commands

## Installation

```bash
uv sync
```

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
