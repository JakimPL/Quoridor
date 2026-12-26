mod common;

use std::collections::HashSet;

use common::unlimited_variant;
use quoridor_engine::action::{Action, Orientation};
use quoridor_engine::bits::members;
use quoridor_engine::geometry::Geometry;
use quoridor_engine::position::{Position, WallVerdict};

const GAMES_PER_VARIANT: u64 = 20;
const MOVES_PER_GAME: usize = 120;

type Square = (i32, i32);
type Side = (Square, Square);

/// A linear congruential generator, which keeps the games reproducible.
struct Random(u64);

impl Random {
    fn below(&mut self, bound: usize) -> usize {
        self.0 = self.0.wrapping_mul(6_364_136_223_846_793_005).wrapping_add(1_442_695_040_888_963_407);
        ((self.0 >> 33) as usize) % bound
    }

    /// Prefers walls, so that boards fill up and routes become scarce.
    fn choose(&mut self, actions: &[Action]) -> Action {
        let walls: Vec<Action> = actions.iter().copied().filter(|action| matches!(action, Action::Wall(_))).collect();
        if !walls.is_empty() && self.below(4) > 0 {
            walls[self.below(walls.len())]
        } else {
            actions[self.below(actions.len())]
        }
    }
}

/// The route rule written out square by square, independent of the engine's bitboards.
struct PlainBoard {
    width: i32,
    height: i32,
    closed: HashSet<Side>,
}

impl PlainBoard {
    fn new(geometry: &Geometry, position: &Position) -> Self {
        let mut board = Self {
            width: i32::from(geometry.rules.width),
            height: i32::from(geometry.rules.height),
            closed: HashSet::new(),
        };
        for orientation in [Orientation::Horizontal, Orientation::Vertical] {
            for anchor in members(position.walls(orientation)) {
                board.close(geometry, orientation, anchor);
            }
        }
        board
    }

    fn close(&mut self, geometry: &Geometry, orientation: Orientation, anchor: u8) {
        let (column, row) = self.square(anchor);
        for step in 0..i32::from(geometry.rules.wall_length) {
            let side = match orientation {
                Orientation::Horizontal => ((column + step, row), (column + step, row + 1)),
                Orientation::Vertical => ((column, row + step), (column + 1, row + step)),
            };
            self.closed.insert(side);
        }
    }

    fn square(&self, index: u8) -> Square {
        (i32::from(index) % self.width, i32::from(index) / self.width)
    }

    fn area_around(&self, start: Square) -> HashSet<Square> {
        let mut area = HashSet::from([start]);
        let mut pending = vec![start];
        while let Some((column, row)) = pending.pop() {
            for next in [(column + 1, row), (column - 1, row), (column, row + 1), (column, row - 1)] {
                let side = ((column, row).min(next), (column, row).max(next));
                let is_inside = (0..self.width).contains(&next.0) && (0..self.height).contains(&next.1);
                if is_inside && !self.closed.contains(&side) && area.insert(next) {
                    pending.push(next);
                }
            }
        }
        area
    }

    fn has_route(&self, geometry: &Geometry, position: &Position, player: usize) -> bool {
        let area = self.area_around(self.square(position.pawn(player)));
        members(geometry.goals[player]).any(|goal| area.contains(&self.square(goal)))
    }
}

fn check_every_wall(geometry: &Geometry, position: &Position, legal: &HashSet<Action>) -> usize {
    let mut route_closures = 0;
    for index in 0..geometry.slots.len() as u16 {
        let slot = &geometry.slots[usize::from(index)];
        let verdict = position.wall_verdict(geometry, index);
        assert_eq!(verdict == WallVerdict::Legal, legal.contains(&Action::Wall(index)), "{slot:?} in {position:?}");
        if matches!(verdict, WallVerdict::NoWallsLeft | WallVerdict::Overlaps | WallVerdict::Crosses) {
            continue;
        }
        let mut board = PlainBoard::new(geometry, position);
        board.close(geometry, slot.orientation, slot.anchor);
        let cut_off = (0..geometry.player_count()).find(|&player| !board.has_route(geometry, position, player));
        let expected = cut_off.map_or(WallVerdict::Legal, WallVerdict::ClosesRoute);
        assert_eq!(verdict, expected, "{slot:?} in {position:?}");
        route_closures += usize::from(cut_off.is_some());
    }
    route_closures
}

fn play_random_games(geometry: &Geometry) {
    let mut route_closures = 0;
    for seed in 0..GAMES_PER_VARIANT {
        let mut random = Random(seed);
        let mut position = Position::initial(geometry);
        for _ in 0..MOVES_PER_GAME {
            if position.winner(geometry).is_some() {
                break;
            }
            let actions = position.legal_actions(geometry);
            route_closures += check_every_wall(geometry, &position, &actions.iter().copied().collect());

            let board = PlainBoard::new(geometry, &position);
            for player in 0..geometry.player_count() {
                assert!(board.has_route(geometry, &position, player), "player {player} is jailed in {position:?}");
            }
            if geometry.player_count() == 2 {
                assert_ne!(position.pawn_targets(geometry), 0, "no pawn move in {position:?}");
            }
            position = position.after(geometry, random.choose(&actions));
        }
    }
    assert!(route_closures > 0, "the games must reach positions where a wall closes the last route");
}

macro_rules! route_rule_tests {
    ($($name:ident: $width:expr, $height:expr, $walls:expr, $length:expr, $players:expr;)*) => {
        $(#[test]
        fn $name() {
            play_random_games(&unlimited_variant($width, $height, $walls, $length, $players));
        })*
    };
}

route_rule_tests! {
    standard_board: 9, 9, 10, 2, 2;
    small_board: 5, 5, 6, 2, 2;
    narrow_board: 3, 9, 8, 2, 2;
    even_board: 6, 4, 8, 2, 2;
    single_square_walls: 5, 6, 14, 1, 2;
    long_walls: 7, 8, 8, 3, 2;
    largest_board: 16, 8, 20, 2, 2;
    four_players: 9, 9, 8, 2, 4;
    four_players_on_a_small_board: 5, 5, 4, 2, 4;
}
