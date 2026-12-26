# Training a model

This guide moves the project to a computer with an NVIDIA graphics card, trains a model there, and brings the result back. The commands are the same on Linux and Windows.

## Set up the computer

You need the programs listed in the [README](../README.md) and a recent NVIDIA driver. The page is only needed for playing.

```bash
git clone <address of the repository>
cd Quoridor
uv sync --extra cuda
```

Check that the graphics card is found. This prints `True`:

```bash
uv run --extra cuda python -c "import torch; print(torch.cuda.is_available())"
```

On a computer without a graphics card, use `cpu` in place of `cuda`. That is enough to try things out.

## Settings

There are two kinds of settings files, kept apart on purpose:

- **Experiments** in `configurations/experiments` describe what is learned: the board, the network, and how it plays and learns. A run keeps its experiment from start to end.
- **Hardware** in `configurations/hardware` describes the computer. It can change at any time, even in the middle of a run.

For a new computer, copy the closest hardware file and adjust it:

- `threads`: processor threads used for the search. Leave one or two free.
- `parallel_games`: games played at once. More games use the graphics card better and need more memory.
- `waiting_per_game`: positions each game sends to the network at once. Higher is faster and makes the search slightly less careful.
- `largest_data_gigabytes`: space for recorded games. The oldest are deleted first.

## Measure the speed

```bash
uv run --extra cuda quoridor-train --hardware configurations/hardware/rtx_4070.toml benchmark --experiment configurations/experiments/nine_by_nine.toml
```

This tries several numbers of parallel games. Pick the smallest one after which the speed hardly grows. If the graphics card runs out of memory, choose a lower number.

## Train

Start with the small board. It learns quickly and shows that everything works:

```bash
uv run --extra cuda quoridor-train --hardware configurations/hardware/rtx_4070.toml run runs/five_by_five --experiment configurations/experiments/five_by_five.toml --iterations 50
```

Then train on the full board in the same way, with `nine_by_nine.toml` and a folder of its own.

Each iteration plays games, learns from the recent ones, saves a model, and prints one line with the results and the time it took.

- **Stop** with Ctrl+C at any time. At most the current iteration is lost.
- **Continue** by running the same command again. A higher number of iterations extends the run.
- **Move** a run to another computer by copying its folder.

## See whether it gets better

Falling losses show that the network follows its own games. Only matches show that it plays better:

```bash
uv run --extra cuda quoridor-train --hardware configurations/hardware/rtx_4070.toml match runs/five_by_five/models/iteration_00049.pt runs/five_by_five/models/iteration_00010.pt
```

Use `hand-written` as the second player to compare with the opponent that uses no network.

The small board also has a known answer. With 5 walls each on 5 × 5, the [first player wins](https://github.com/grantslatton/quoridor-solving) with perfect play. The share of games won by the first player, printed after each iteration, should rise as the model improves.

## Files of a run

- `experiment.json`: the settings of the run
- `models/`: one file per iteration, each complete on its own
- `metrics.jsonl`: the results of every iteration
- `checkpoint.pt`: everything needed to continue
- `games/`: the recent games the network learns from

To use a model elsewhere, copy its single file from `models/`.
