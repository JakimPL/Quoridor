//! Compares exact results on small boards with the table published at
//! <https://github.com/grantslatton/quoridor-solving>.

mod common;

use std::collections::HashMap;

use common::unlimited_variant;
use quoridor_engine::action::Action;
use quoridor_engine::geometry::Geometry;
use quoridor_engine::position::Position;

const DEEPEST_SEARCH: u32 = 60;

/// What is known about a position: a win needs at least one depth, a failure holds up to another.
#[derive(Clone, Copy, Default)]
struct Knowledge {
    wins_within: Option<u32>,
    fails_within: Option<u32>,
}

struct Solver<'a> {
    geometry: &'a Geometry,
    target: usize,
    known: HashMap<Position, Knowledge>,
}

impl Solver<'_> {
    /// Tells whether the target player can force a win within a number of moves.
    fn forces_win(&mut self, position: &Position, depth: u32) -> bool {
        if let Some(winner) = position.winner(self.geometry) {
            return winner == self.target;
        }
        if depth == 0 || self.is_out_of_reach(position, depth) {
            return false;
        }
        let knowledge = self.known.get(position).copied().unwrap_or_default();
        if knowledge.wins_within.is_some_and(|known| known <= depth) {
            return true;
        }
        if knowledge.fails_within.is_some_and(|known| known >= depth) {
            return false;
        }

        let is_target_to_move = position.side_to_move() == self.target;
        let mut children = position.legal_actions(self.geometry);
        children.sort_by_key(|&action| self.priority(position, action));
        let wins = if is_target_to_move {
            children.iter().any(|&action| self.forces_win(&position.after(self.geometry, action), depth - 1))
        } else {
            children.iter().all(|&action| self.forces_win(&position.after(self.geometry, action), depth - 1))
        };

        let entry = self.known.entry(*position).or_default();
        if wins {
            entry.wins_within = Some(depth);
        } else {
            entry.fails_within = Some(depth);
        }
        wins
    }

    /// A pawn covers at most two steps per move, so a distant goal rules out a win in time.
    fn is_out_of_reach(&self, position: &Position, depth: u32) -> bool {
        let steps = u32::from(position.route(self.geometry, self.target).expect("the route rule holds").length);
        let own_moves = if position.side_to_move() == self.target { depth.div_ceil(2) } else { depth / 2 };
        steps > 2 * own_moves
    }

    fn priority(&self, position: &Position, action: Action) -> i32 {
        let next = position.after(self.geometry, action);
        let mover = position.side_to_move();
        let length = |player| i32::from(next.route(self.geometry, player).expect("the route rule holds").length);
        length(mover) - length(1 - mover)
    }
}

fn winner(width: u8, height: u8, walls_per_player: u8) -> usize {
    let geometry = unlimited_variant(width, height, walls_per_player, 2, 2);
    let start = Position::initial(&geometry);
    let mut solvers = [0, 1].map(|target| Solver { geometry: &geometry, target, known: HashMap::new() });
    for depth in 1..=DEEPEST_SEARCH {
        for solver in &mut solvers {
            if solver.forces_win(&start, depth) {
                return solver.target + 1;
            }
        }
    }
    panic!("no forced win on {width} x {height} with {walls_per_player} walls");
}

macro_rules! published_results {
    ($($name:ident: $width:expr, $height:expr, $winners:expr;)*) => {
        $(#[test]
        fn $name() {
            for (walls_per_player, expected) in $winners.into_iter().enumerate() {
                assert_eq!(winner($width, $height, walls_per_player as u8), expected, "{walls_per_player} walls");
            }
        })*
    };
}

published_results! {
    two_by_three: 2, 3, [2, 1, 1, 1, 1];
    three_by_three: 3, 3, [2, 2, 2, 2, 2];
    four_by_three: 4, 3, [2, 2, 2, 1, 1];
    five_by_three: 5, 3, [2, 2, 2, 1, 1];
    six_by_three: 6, 3, [2, 2, 2, 2, 1];
    three_by_five: 3, 5, [2, 2, 2, 1, 2];
    four_by_five: 4, 5, [2, 2, 2];
    two_by_seven: 2, 7, [2, 2, 1, 1, 1];
    three_by_seven: 3, 7, [2, 2, 2];
    five_by_five: 5, 5, [2, 2, 2];
}
