mod pawn_moves;
mod setup;
mod wall_moves;

pub use setup::{Setup, SetupError};
pub use wall_moves::WallVerdict;

use crate::action::{Action, Orientation};
use crate::bits::{SquareSet, members};
use crate::geometry::{Geometry, WallSlot};
use crate::routes::{Barriers, Route};
use crate::rules::MAXIMUM_PLAYERS;

/// The pawns, walls, supplies, and player to move at one moment of a game.
///
/// Two positions compare equal exactly when they count as a repetition of each other.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Position {
    barriers: Barriers,
    horizontal_walls: SquareSet,
    vertical_walls: SquareSet,
    /// Inner corners of the horizontal walls, which vertical walls may not cross.
    horizontal_corners: SquareSet,
    /// Inner corners of the vertical walls, which horizontal walls may not cross.
    vertical_corners: SquareSet,
    /// Corners reached by any wall.
    touched_corners: SquareSet,
    pawns: [u8; MAXIMUM_PLAYERS],
    walls_left: [u8; MAXIMUM_PLAYERS],
    side_to_move: u8,
}

impl Position {
    /// Returns the position in which a game starts.
    pub fn initial(geometry: &Geometry) -> Self {
        let mut pawns = [0; MAXIMUM_PLAYERS];
        let mut walls_left = [0; MAXIMUM_PLAYERS];
        for (player, &start) in geometry.starts.iter().enumerate() {
            pawns[player] = start;
            walls_left[player] = geometry.rules.walls_per_player;
        }
        Self {
            barriers: Barriers { width: geometry.rules.width, north: geometry.north_edge, east: geometry.east_edge },
            horizontal_walls: 0,
            vertical_walls: 0,
            horizontal_corners: 0,
            vertical_corners: 0,
            touched_corners: 0,
            pawns,
            walls_left,
            side_to_move: 0,
        }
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

    pub fn barriers(&self) -> &Barriers {
        &self.barriers
    }

    /// Returns the anchors of the walls with the given orientation.
    pub fn walls(&self, orientation: Orientation) -> SquareSet {
        match orientation {
            Orientation::Horizontal => self.horizontal_walls,
            Orientation::Vertical => self.vertical_walls,
        }
    }

    pub fn has_same_walls(&self, other: &Self) -> bool {
        self.horizontal_walls == other.horizontal_walls && self.vertical_walls == other.vertical_walls
    }

    /// Returns the player whose pawn stands on their goal line.
    pub fn winner(&self, geometry: &Geometry) -> Option<usize> {
        (0..geometry.player_count()).find(|&player| geometry.goals[player] >> self.pawns[player] & 1 == 1)
    }

    /// Finds a shortest route for a player. The route rule guarantees that one exists.
    pub fn route(&self, geometry: &Geometry, player: usize) -> Option<Route> {
        self.barriers.shortest_route(self.pawns[player], geometry.goals[player])
    }

    /// Lists every legal action. A player with nothing else to do passes.
    pub fn legal_actions(&self, geometry: &Geometry) -> Vec<Action> {
        let mut actions: Vec<Action> = members(self.pawn_targets(geometry)).map(Action::Pawn).collect();
        self.for_each_legal_wall(geometry, |slot| actions.push(Action::Wall(slot)));
        if actions.is_empty() {
            actions.push(Action::Pawn(self.pawns[self.side_to_move()]));
        }
        actions
    }

    pub fn is_legal(&self, geometry: &Geometry, action: Action) -> bool {
        match action {
            Action::Pawn(square) if square == self.pawns[self.side_to_move()] => {
                self.legal_actions(geometry) == [action]
            }
            Action::Pawn(square) => self.pawn_targets(geometry) >> square & 1 == 1,
            Action::Wall(slot) => self.wall_verdict(geometry, slot) == WallVerdict::Legal,
        }
    }

    /// Returns the position after a legal action.
    pub fn after(&self, geometry: &Geometry, action: Action) -> Self {
        let mut next = *self;
        match action {
            Action::Pawn(square) => next.pawns[self.side_to_move()] = square,
            Action::Wall(slot) => {
                next.put_wall(&geometry.slots[usize::from(slot)]);
                next.walls_left[self.side_to_move()] -= 1;
            }
        }
        next.side_to_move = (self.side_to_move + 1) % geometry.rules.players;
        next
    }

    fn put_wall(&mut self, slot: &WallSlot) {
        self.barriers = self.barriers_with(slot);
        self.touched_corners |= slot.corners;
        match slot.orientation {
            Orientation::Horizontal => {
                self.horizontal_walls |= 1 << slot.anchor;
                self.horizontal_corners |= slot.inner_corners;
            }
            Orientation::Vertical => {
                self.vertical_walls |= 1 << slot.anchor;
                self.vertical_corners |= slot.inner_corners;
            }
        }
    }

    fn barriers_with(&self, slot: &WallSlot) -> Barriers {
        let mut barriers = self.barriers;
        match slot.orientation {
            Orientation::Horizontal => barriers.north |= slot.grooves,
            Orientation::Vertical => barriers.east |= slot.grooves,
        }
        barriers
    }
}
