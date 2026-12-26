use std::collections::HashMap;

use quoridor_engine::action::Action;
use quoridor_engine::geometry::Geometry;
use quoridor_engine::position::Position;

const LONGEST_STEP: u32 = 2;

#[derive(Clone, Copy, Default)]
struct ProvenDepths {
    win: Option<u32>,
    no_win: Option<u32>,
}

pub struct Solver<'a> {
    geometry: &'a Geometry,
    target: usize,
    proven: HashMap<Position, ProvenDepths>,
}

impl<'a> Solver<'a> {
    pub fn new(geometry: &'a Geometry, target: usize) -> Self {
        Self { geometry, target, proven: HashMap::new() }
    }

    pub fn forces_win(&mut self, position: &Position, depth: u32) -> bool {
        if let Some(winner) = position.winner(self.geometry) {
            return winner == self.target;
        }
        if self.is_goal_out_of_reach(position, depth) {
            return false;
        }
        self.recall(position, depth).unwrap_or_else(|| {
            let wins = self.search(position, depth);
            self.remember(position, depth, wins);
            wins
        })
    }

    fn search(&mut self, position: &Position, depth: u32) -> bool {
        let mut actions = position.legal_actions(self.geometry);
        actions.sort_by_cached_key(|&action| self.race_deficit(position, action));
        let is_target_to_move = position.side_to_move() == self.target;
        let mut wins_after = |action| self.forces_win(&position.after(self.geometry, action), depth - 1);
        if is_target_to_move {
            actions.into_iter().any(&mut wins_after)
        } else {
            actions.into_iter().all(&mut wins_after)
        }
    }

    fn recall(&self, position: &Position, depth: u32) -> Option<bool> {
        let proven = self.proven.get(position)?;
        if proven.win.is_some_and(|known| known <= depth) {
            Some(true)
        } else if proven.no_win.is_some_and(|known| known >= depth) {
            Some(false)
        } else {
            None
        }
    }

    fn remember(&mut self, position: &Position, depth: u32, wins: bool) {
        let proven = self.proven.entry(*position).or_default();
        if wins {
            proven.win = Some(depth);
        } else {
            proven.no_win = Some(depth);
        }
    }

    fn is_goal_out_of_reach(&self, position: &Position, depth: u32) -> bool {
        let moves = if position.side_to_move() == self.target { depth.div_ceil(2) } else { depth / 2 };
        self.route_length(position, self.target) > LONGEST_STEP * moves
    }

    fn race_deficit(&self, position: &Position, action: Action) -> i64 {
        let next = position.after(self.geometry, action);
        let mover = position.side_to_move();
        i64::from(self.route_length(&next, mover)) - i64::from(self.route_length(&next, 1 - mover))
    }

    fn route_length(&self, position: &Position, player: usize) -> u32 {
        let route = position.shortest_route(self.geometry, player).expect("every player has a route");
        u32::from(route.length)
    }
}
