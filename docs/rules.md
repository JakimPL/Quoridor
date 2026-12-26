# Rules of the game

This document defines the exact rules the engine plays by. The [official rule booklet](https://export.gigamic.com/wp-content/uploads/2021/01/INS-RULES-QUORIDOR_10-2016.pdf) is short and leaves several cases open. Each such case is settled here, with the reason for the choice.

## Setup

| Setting | Standard value | Meaning |
|---|---|---|
| Width × height | 9 × 9 | Squares on the board: at least 2 columns (3 with four players), at least 3 rows, at most 128 squares |
| Walls per player | 10 | Walls each player holds at the start |
| Wall length | 2 | Number of squares a wall spans |
| Players | 2 | 2 or 4 |
| Repetition limit | 3 | Occurrences of one position that end the game in a draw |
| Move limit | 200 | Total moves that end the game in a draw |

Columns are lettered from `a`, left to right. Rows are numbered from `1`, bottom to top.

- **Two players:** player 1 starts in the middle of the bottom row and player 2 in the middle of the top row.
- **Four players:** the order is clockwise: bottom, left, top, right. The standard supply is 5 walls each.
- **Even widths and heights:** the starting square is the one just right of the center line, or just above it, for every player concerned.

Each player's **goal line** is the whole edge row or column opposite their starting side.

## A turn

The player to move does exactly one of two things: moves their pawn, or places one wall from their supply. A player with an empty supply moves their pawn.

## Moving a pawn

Two squares are **connected** when they share a side and no wall lies between them.

1. **Step.** The pawn moves to a connected, empty square.
2. **Jump.** When a connected square holds another pawn, the moving pawn may land on the square directly behind that pawn. The squares must be connected and the landing square empty.
3. **Side jump.** When the straight jump is unavailable, the pawn may land to the left or right of the other pawn. The landing square must be empty and connected to the other pawn's square.

A straight jump is unavailable when a wall, the edge of the board, or another pawn is behind the pawn being jumped. The side jump exists only in these cases.

- **The edge of the board** counts as a wall. The booklet mentions walls only; Sigma and OpenSpiel both read it this way.
- **A second pawn behind the first** arises with four players. The English booklet says only that jumping two pawns is forbidden. The German booklet states that the side jump is then allowed, and the engine follows it.

## Placing a wall

A wall lies in the groove between two lines of squares and spans exactly the wall length. A placement is legal when all of these hold:

1. The player has a wall left.
2. The whole wall lies inside the board, between squares.
3. The wall overlaps no other wall, not even partly.
4. The wall crosses no other wall. Two walls cross when an inner point of one lies on an inner point of the other. Walls may touch end to end, in an L, or in a T, and a wall may pass between two walls that meet end to end.
5. The [route rule](#the-route-rule) holds after the placement.

Walls stay in place for the rest of the game.

## The route rule

The booklet says that "an access to the goal line must always be left open". The engine reads this as follows.

> After a wall is placed, **every player**, including the one who placed it, must have a route: a chain of connected squares from the square their pawn stands on to any square of their goal line.

The details that matter:

- **Every player is protected.** Cutting off yourself is as illegal as cutting off an opponent.
- **The route starts at the pawn's current square.** An area closed on all sides is legal when it leaves every pawn a route. The same wall is illegal when a pawn inside the area would lose its last route.
- **Any goal square counts.** Closing part of a goal line is legal while another part stays reachable.
- **Pawns are ignored.** A pawn standing in a corridor neither closes the route nor opens one. Only walls and the edge of the board shape a route.
- **Jumps are ignored.** A route consists of single steps.
- **The length is free.** One route is enough, however long it is.

### Why a player can never be jailed

Pawn moves keep the rule true. Every step and jump passes only between connected squares, so a pawn always stays in an area that contains one of its goal squares. A route therefore exists at every moment of the game, for every player.

With two players, the player to move always has at least one pawn move:

- A pawn that has yet to reach its goal has a route, so it has at least one connected square. If any such square is empty, the pawn steps there.
- Otherwise its only connected square holds the opponent.
  - If the route continues past the opponent, it goes straight on or to a side. A route straight on gives the straight jump. A route to a side gives a side jump, or the straight jump when that is open.
  - If the route ends on the opponent's square, the opponent's own route needs a way out of these two squares. Their only way out is past the opponent's square, so again one of the jumps is available.

An opponent's pawn can stand in the way, but only for a while: a player who runs out of walls has to move their pawn.

With four players, several pawns together can leave a player without any legal move. That player's turn passes: the pawn stays on its square. Passing is legal only in this case.

## End of the game

These are checked after every move, in this order:

1. **Win.** A pawn that reaches any square of its goal line wins at once, even on the last move the limit allows.
2. **Draw by repetition.** The same position has occurred as many times as the repetition limit. A position consists of the pawns, the walls, each player's supply, and the player to move.
3. **Draw by move limit.** The total number of moves by all players has reached the move limit.

The booklet has no draws. Computer training needs every game to end, so both limits are part of the standard setup, and either can be switched off.

## Notation

- **Pawn move:** the square the pawn lands on, such as `e2`.
- **Wall:** the lower-left square the wall touches, followed by `h` or `v`.
  - `e3h` lies horizontally above `e3` and `f3`.
  - `e3v` lies vertically to the right of `e3` and `e4`.
- **Pass:** the pawn's own square.

A **position** has five parts separated by `/`: horizontal walls, vertical walls, pawns, walls left, and the player to move. For example, `e3d5 / f6 / e2 e8 / 8 9 / 1` has horizontal walls `e3h` and `d5h`, and a vertical wall `f6v`.

## How other engines differ

| Case | This engine | [Sigma](https://github.com/bartolomeo3000/SigmaQuoridor) | [OpenSpiel](https://github.com/google-deepmind/open_spiel) |
|---|---|---|---|
| Third occurrence of a position | Draw | The move leading to it is illegal | Allowed |
| Move limit on 9 × 9 | 200 | 200 | 324 |
| Side jump past a second pawn (four players) | Allowed | Two players only | Forbidden |
| Board sizes | Any, up to 128 squares | Odd squares up to 9 × 9 | Squares up to 25 × 25 |
| Wall length | Any | 2 | 2 |

Steps, jumps, wall placement, and the route rule are the same in all three for two players.

## How the rules are checked

The tests compare the engine with four independent sources:

- **A plain version of these rules**, written square by square in `tests/referees/plain_rules.py`. It covers every setting, including four players and other wall lengths.
- **Sigma**, through recorded games with every legal move in `tests/referees/data`.
- **OpenSpiel**, through random games on square boards. It marks its own Quoridor as having known issues, so the plain version decides in case of doubt.
- **Published results for small boards**, computed by a [separate solver](https://github.com/grantslatton/quoridor-solving). The winner under perfect play depends on every rule at once.
