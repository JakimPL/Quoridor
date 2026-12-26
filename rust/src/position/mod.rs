mod pawn_moves;
mod setup;
mod wall_moves;
mod walls;

pub use setup::{Setup, SetupError};
pub use wall_moves::WallVerdict;
pub use walls::Walls;

use crate::action::Action;
use crate::bits::{contains, members};
use crate::board::Route;
use crate::geometry::Geometry;
use crate::rules::MAXIMUM_PLAYERS;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Position {
    walls: Walls,
    pawns: [u8; MAXIMUM_PLAYERS],
    walls_left: [u8; MAXIMUM_PLAYERS],
    side_to_move: u8,
}

impl Position {
    pub fn initial(geometry: &Geometry) -> Self {
        let mut position = Self {
            walls: Walls::none(&geometry.rules.board()),
            pawns: [0; MAXIMUM_PLAYERS],
            walls_left: [0; MAXIMUM_PLAYERS],
            side_to_move: 0,
        };
        for (player, seat) in geometry.seats.iter().enumerate() {
            position.pawns[player] = seat.start;
            position.walls_left[player] = geometry.rules.walls_per_player;
        }
        position
    }

    pub fn walls(&self) -> &Walls {
        &self.walls
    }

    pub fn side_to_move(&self) -> usize {
        usize::from(self.side_to_move)
    }

    pub fn pawn(&self, player: usize) -> u8 {
        self.pawns[player]
    }

    pub fn walls_left(&self, player: usize) -> u8 {
        self.walls_left[player]
    }

    pub fn winner(&self, geometry: &Geometry) -> Option<usize> {
        (0..geometry.player_count()).find(|&player| contains(geometry.seats[player].goal, self.pawns[player]))
    }

    pub fn shortest_route(&self, geometry: &Geometry, player: usize) -> Option<Route> {
        self.walls.barriers().shortest_route(self.pawns[player], geometry.seats[player].goal)
    }

    pub fn shortest_path(&self, geometry: &Geometry, player: usize) -> Option<Vec<u8>> {
        self.walls.barriers().shortest_path(self.pawns[player], geometry.seats[player].goal)
    }

    pub fn legal_actions(&self, geometry: &Geometry) -> Vec<Action> {
        let mut actions: Vec<Action> = members(self.pawn_targets(geometry)).map(Action::Pawn).collect();
        self.for_each_legal_wall(geometry, |slot| actions.push(Action::Wall(slot)));
        if actions.is_empty() {
            actions.push(self.pass());
        }
        actions
    }

    pub fn is_legal(&self, geometry: &Geometry, action: Action) -> bool {
        if action == self.pass() {
            return self.legal_actions(geometry) == [action];
        }
        match action {
            Action::Pawn(square) => contains(self.pawn_targets(geometry), square),
            Action::Wall(slot) => self.wall_verdict(geometry, slot) == WallVerdict::Legal,
        }
    }

    pub fn after(&self, geometry: &Geometry, action: Action) -> Self {
        let mut next = *self;
        match action {
            Action::Pawn(square) => next.pawns[self.side_to_move()] = square,
            Action::Wall(slot) => {
                next.walls.put(geometry.slot(slot));
                next.walls_left[self.side_to_move()] -= 1;
            }
        }
        next.side_to_move = (self.side_to_move + 1) % geometry.rules.players;
        next
    }

    fn pass(&self) -> Action {
        Action::Pawn(self.pawns[self.side_to_move()])
    }
}
