# Handover

This document is for whoever continues the project, person or agent. It records where things stand, why they are the way they are, what is proven, and what comes next in detail. Written on 2026-12-26.

**The goal:** play Quoridor against a strong computer, learn good strategy, and analyze games the way chess players do. The target is the standard two-player game: 9 × 9 squares, 10 walls each, wall length 2.

## Where things stand

| Part | State |
|---|---|
| Rules engine (Rust), any board size, wall length, 2 or 4 players | Done and verified against four independent sources |
| Search with a hand-written judgment | Done, tuned |
| Local server and web page: play, hints, live analysis, custom boards, its own palette and typeface | Done |
| Training system: self-play, learning, matches, resumable runs | Done, proven on the processor with a tiny board |
| Training on a graphics card | **Never run yet** |
| Using a trained model in the page | Missing |
| Review of whole games, saved games | Missing |

## First steps for a newcomer

1. Read [rules.md](rules.md). It is the contract for the engine, especially the route rule.
2. Install and play one game, following the [README](../README.md).
3. Run the checks: `just check` for the engine and Python, `just check-page` for the page.
4. Read [training.md](training.md) before touching a training run.

## Working agreements with the owner

These come from the owner and apply to everyone who works here.

**Code**
- No code comments in any language, including Rust `///`, CSS, and configuration. Comments go stale; names and types carry the meaning. Python docstrings are welcome where they explain intent.
- Small modules and functions with one responsibility. When a function needs an explanation, a concept is missing: give it a type. The model example is `GrooveLine` in `rust/src/board`, which replaced one function full of offsets and strides.
- Full names without abbreviations. Complete types, checked with strict `mypy`. No bare `except`.
- Settings that people may change belong in settings files or named constants at the top of a module.
- Run `pre-commit` after each step.

**Tests**
- Tests follow the ownership of the code. Shipped setting values are choices and stay untested.
- When a test and the code disagree, find out which one is wrong before changing either.

**Git**
- Finished work may be committed without asking. The message is one line of the form `Did: what`, with nothing below it: no notes, co-authors, or tool names.
- The owner pushes. Ask before using `git stash`, `gh`, or `glab`.
- Extra worktrees belong in `.worktrees`, which git ignores.

**Working style**
- Stop after each phase, say what comes next, and wait.
- Ask before starting any long training run, and give a time estimate based on a measurement.
- Never send personal details to any service.

**Page design**
- Dark, with a restrained Tron flavor: light carries meaning, such as whose turn it is. Vaporwave looks are out, and so is anything generic.
- Show, don't tell. Remove text that repeats what the picture says.
- Changing content never moves or resizes another part of the page. `web/tests/browser/layout.spec.ts` guards this.
- Messages are plain American English for ordinary players and live in `web/src/messages.ts`.
- The palette is called Flame Test: sodium yellow against potassium violet, white-hot walls, and red only for a refused wall. The players stay distinguishable in all common kinds of color blindness, and by shape. Color tokens are named by role (`--player-first`, `--player-second`), so a new palette needs no renaming.
- The typeface is B612, made for aircraft displays, under the SIL Open Font License. It ships with the page.
- Suggested moves stay fainter than placed walls and pawns. The rule is in `web/src/board/candidateLook.ts`.

## How it fits together

```
rust/src            rules, search, self-play, the network's view of a position
  board, geometry     squares, grooves, barriers, routes, wall slots
  position, game      legal moves, setup checks, results, repetition
  search              tree, pausable searches, hand-written judgment, pools
  neural              planes, frames, policy mapping, packed positions
  self_play           many games at once, recorded turns
  python              bindings, available as quoridor._engine
src/quoridor
  game                settings, actions, notation, single games
  analysis            search, opponent levels, hints
  api                 FastAPI server and the analysis WebSocket
  model               network, model files, evaluation on any device
  matches             players, matches, ratings
  training            settings, replay, learner, runs, commands
web                 React page, built into src/quoridor/page
configurations      experiments (what is learned) and hardware (this computer)
```

- **The engine is the only authority on rules.** The page asks the server for legal moves and for the reason a wall is refused.
- **The server keeps no games.** Every request carries the whole game, so the page can step back and branch freely.
- **Action numbers:** pawn target squares first (row by row from `a1`), then horizontal walls, then vertical walls, each ordered by anchor square. On 9 × 9 that is 81 + 64 + 64 = 209.
- **Searches can pause.** `TreeWalk` stops at a position and waits, `PausableSearch` collects waiting positions, and `SearchPool` and `SelfPlay` turn those of many games into one batch for the network.
- **PyTorch is optional.** The game runs without it. Install it with the extra `cpu` or `cuda`.

## Decisions and their reasons

| Decision | Reason |
|---|---|
| Rust engine with Python around it | Search speed decides how fast a model learns |
| Own game interface | Gymnasium is made for single agents; tree search needs millions of cheap state copies |
| OpenSpiel only as a referee | It is limited to square boards and length-2 walls, and its AlphaZero is not meant to scale |
| Third repetition and move 200 are draws | Self-play has to end; both limits are configurable |
| Every player keeps a route, the wall's owner included | The booklet is vague; the German edition forbids cutting off *any* player |
| Position always shown from the mover's side | The network learns one game instead of two |
| Hand-written warm start | Another project saw 94% draws when starting from a random network |
| Experiment and hardware settings are separate files | A run can move between computers and stay comparable |
| Averaged weights play the games | Another project broke a long plateau with averaging and a lower learning rate |

## What has been proven

**Rules**
- 986,115 positions compared with SigmaQuoridor without a difference, including 307,236 walls refused by the route rule and 177,903 positions with a possible jump. A sample of recorded games is part of the tests.
- Exact winners on ten small boards match a published solver, including wall counts where the winner flips.
- OpenSpiel and a plain Python version agree in random games. OpenSpiel marks its own Quoridor as having known issues.
- Four deliberately broken engines were all caught by the tests.

**Speed, on a busy 24-core laptop processor**
- Legal moves of a position: about 0.2 microseconds on one core.
- Search with the hand-written judgment: about 72,000 simulations per second on 9 × 9.
- Self-play search for the network: about 92,000 positions per second on 4 threads. The graphics card will be the limit.

**Opponent**
- Tuning the judgment gave 80% ± 4% against its earlier version in 148 games. Walls had been valued too low.
- Four times the thinking time gives about 64% against itself.

**Learning**, with `check.toml` (5 × 5, 2 walls each) and 20 iterations, about 25 seconds on the processor
- Last model against the first: 199 wins, 1 loss at 40 simulations; 78% with almost no search.
- Against the hand-written opponent at equal simulations: 52% ± 3.5%.
- The second player's share of wins rose from half to about 70%. The solver says the second player wins this board.

## What is still open or unproven

- **Nothing has run on a graphics card.** That covers `uses_half_precision`, memory use, and `configurations/hardware/rtx_4070.toml`, whose values are guesses.
- The page has only been tested in Chrome, with simulated touch.
- The opponent levels in `src/quoridor/analysis/opponent.py` were set by judgment.
- The plan once included SigmaQuoridor's network as a stand-in on the analysis board until ours is stronger. It has not been built. Step 6 below covers the adapter.
- The learning rate is constant, and a run refuses changed experiment settings. A schedule has to be added before long runs.
- Unfinished self-play games carry over to the next iteration, and a restart drops them. The first iteration after a start therefore holds more short games.
- A search keeps about 130 moves per position. The live analysis stops at 60,000 simulations to limit memory.

## Traps already found

- **A progress bar once controlled the work.** `tqdm` stops counting when output goes to a file, and self-play hung forever. Progress display must only display.
- **A mistake in the mirrored or turned view raises no error.** The model just plays worse. `rust/tests/engine/neural_view.rs` guards this; run it after any change to planes, frames, or action order.
- **Browser tests must not depend on the opponent's taste.** They broke when the opponent improved. Use positions with a forced answer, such as `ONLY_A_WALL_AVOIDS_LOSING`.
- **A cut-off browser test run leaves its server on port 8797.** The next run then refuses to start.
- **Read the exit code of the tests themselves.** In a pipe, the shell reports the last command.
- **Thread counts multiply.** Test workers each starting a thread per core made a 7-second test run take three minutes. `tests/conftest.py` limits them.
- **Candidate moves fade by the chance to win they give up.** Shading by search effort made good alternatives look as weak as bad ones.

## The plan

The steps are in order. Each one ends with a check that decides whether to go on.

### 1. Move and prove the graphics card path

The training computer has a GeForce RTX 4070, a 14-core 13th-generation Intel i7, and about 70 GB of free disk. Its operating system and the card's memory (8 GB in laptops, 12 GB in desktops) are still to be confirmed.

1. Follow [training.md](training.md) with the extra `cuda`. The project uses the CUDA 13.2 build of PyTorch, which needs a recent driver.
2. Run `check.toml` with a copy of `rtx_4070.toml` for 20 iterations.
3. Compare the last model with the first and with `hand-written`, using `match`.
4. Run it once with `uses_half_precision` on and once off.
5. Run `benchmark` with `nine_by_nine.toml` and store the best values in the hardware file.

**Done when** the results resemble the processor numbers above, both precisions learn, and the speed on 9 × 9 is written down.

### 2. Prove learning on 5 × 5

The published winners on 5 × 5 are known: the second player with 0–4 walls each, the first player with 5–10.

1. Run `five_by_five.toml` (5 walls each) for about 50 iterations.
2. Add a way to count wins by seat from the plain starting position. `play_match` swaps sides after random openings, which hides the advantage of a side.
3. Repeat with 4 walls each, where the other side should win.

**Done when** strong play from the start favors the first player with 5 walls and the second player with 4, and the model clearly beats `hand-written` at equal simulations.

### 3. Use trained models in the page

1. Give network and hand-written searches one shared interface: `run`, `simulations`, `best_lines`, `best_action`. `Search` in `src/quoridor/analysis/search.py` has it already; a network version can wrap a `SearchPool` with one game.
2. Use it in the three places that search: `opponent.py`, `hint.py`, and `api/analysis_socket.py`.
3. Look for model files in one folder defined in `src/quoridor/paths.py`, and pick the newest whose game settings match. `ModelDescription` holds them.
4. Keep the hand-written opponent for every other setup, and say on the page which one is playing.
5. Keep PyTorch optional: import it only when a model is found.
6. Choose new simulation counts for the three levels. A network needs far fewer simulations, and on a processor each one costs much more.

**Done when** a copied model file changes the opponent, the page names it, and the game still starts on a computer without PyTorch.

### 4. Make self-play faster

Measure first. With the shipped 9 × 9 settings, a move costs about 0.25 × 600 + 0.75 × 100 = 225 simulations. Games of the hand-written opponent last about 74 moves, so an iteration of 2,000 games needs roughly 33 million network answers. Dividing by the measured positions per second gives its duration; 30,000 per second would mean about 18 minutes.

In order of expected gain:

1. **Remember answers.** SigmaQuoridor reports that about 90% of its simulations never reach the network, mainly thanks to a table shared by all games. `Position` can serve as the key. Results and draws are settled before the network is asked, so remembered answers stay valid. Clear the table when the weights change, and add root noise to a copy.
2. **Keep the tree between moves.** Each move starts from an empty tree today.
3. **Solve decided endings exactly.** Once both supplies are empty, the race can be computed.
4. **Tune the card's work:** `torch.compile`, channels-last memory, pinned transfers.

**Done when** the time per 9 × 9 iteration is known and acceptable to the owner.

### 5. Prepare learning for the long run

1. **Add a learning-rate schedule** to the learning settings. Another project sat on a plateau for 135 iterations until it mirrored positions and lowered the rate tenfold. Mirroring is already in place.
2. **Widen the openings.** SigmaQuoridor found that only 42% of its recorded positions were distinct. Possible levers are `varied_moves`, noise, and random starting moves.
3. **Add forced playouts with policy target pruning**, as KataGo does, so that underrated walls get a fair look.
4. **Consider extra targets**, such as game length and final distance to the goal.

Test every change on 5 × 5 or 7 × 7 with matches before using it on 9 × 9.

**Done when** each adopted change has won a match against the version without it.

### 6. Train on 9 × 9

1. Give the owner a time estimate from step 4 and wait for approval. For orientation: SigmaQuoridor reports 35.7 hours on an RTX 5070 Ti for a network of the same size, with 321 rounds of 2,048 games at 800 simulations.
2. Every 10 iterations, play matches against an earlier model and the hand-written opponent.
3. Compare with SigmaQuoridor. Its MIT-licensed network is `docs/models_9x9/best.onnx` in its repository. An adapter needs these facts:
   - It takes the same 8 planes in the same order and orientation. Its distances are divided by 80 with 1.0 for closed areas; ours are divided by width plus height with 2.0 for closed areas.
   - It answers 136 numbers: 8 pawn directions (up, down, left, right, up-left, up-right, down-left, down-right), then horizontal and vertical walls in our order. A straight jump uses the plain direction.
   - Its value is for the player to move, from -1 to 1.
   - It forbids a third repetition, which we count as a draw.
4. Stop when several matches in a row show no gain, then try a lower learning rate or a larger network.

**Done when** the model beats the hand-written opponent and SigmaQuoridor's network at equal simulations, with an error that leaves no doubt.

### 7. Finish the analysis board

1. **Review a whole game:** judge every position with a fixed effort, fill the graph, and mark mistakes by the chance to win they cost.
2. **Save and open games** as files or pasted text. The notation functions exist in `src/quoridor/game/notation.py`; the server needs endpoints for them.
3. **Study tools:** explore openings with the trained model, and practice positions where one move is clearly best.

**Done when** the owner can load a played game, see where it was lost, and try the better line.

### Later

- Four players: the rules support them; the search, the model, and the page are made for two.
- Playing from a phone: the server accepts local connections only. Opening it up needs a decision about who may connect.

## Useful sources

| Source | Good for | License |
|---|---|---|
| [SigmaQuoridor](https://github.com/bartolomeo3000/SigmaQuoridor) | Blueprint for training on one card, rules referee, opponent | MIT, network included |
| [quoridor-solving](https://github.com/grantslatton/quoridor-solving) | Exact winners on small boards | MIT |
| [QZero](https://github.com/nattichai42/quoridor-zero) | Training recipe, KataGo methods, analysis protocol | None stated: ideas only, no code |
| [quoridor-zero](https://github.com/sfitzgerald-x1/quoridor-zero) | Record of plateaus and what broke them | Non-commercial |
| [KataGo paper](https://arxiv.org/abs/1902.10565) | Efficient self-play methods | – |
| [OpenSpiel](https://github.com/google-deepmind/open_spiel) | Rules referee | Apache 2.0 |

Strength and speed figures from other projects are their authors' own claims.
