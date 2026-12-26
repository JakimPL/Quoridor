use std::fmt;

use super::Position;
use crate::board::Orientation;
use crate::geometry::Geometry;

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Setup {
    pub horizontal_walls: Vec<u8>,
    pub vertical_walls: Vec<u8>,
    pub pawns: Vec<u8>,
    pub walls_left: Vec<u8>,
    pub side_to_move: u8,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SetupError {
    PlayerCount,
    SideToMove,
    PawnOutsideBoard,
    PawnsShareSquare,
    TooManyWallsLeft,
    WallOutsideBoard,
    WallsOverlap,
    WallsCross,
    RouteClosed(usize),
}

impl fmt::Display for SetupError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::PlayerCount => formatter.write_str("the position must list one pawn and one wall supply per player"),
            Self::SideToMove => formatter.write_str("the player to move must be one of the players"),
            Self::PawnOutsideBoard => formatter.write_str("every pawn must stand on the board"),
            Self::PawnsShareSquare => formatter.write_str("every pawn must have its own square"),
            Self::TooManyWallsLeft => formatter.write_str("a player holds more walls than the rules allow"),
            Self::WallOutsideBoard => formatter.write_str("every wall must lie inside the board"),
            Self::WallsOverlap => formatter.write_str("two walls overlap"),
            Self::WallsCross => formatter.write_str("two walls cross"),
            Self::RouteClosed(player) => write!(formatter, "player {} has no route to the goal line", player + 1),
        }
    }
}

impl std::error::Error for SetupError {}

impl Position {
    pub fn from_setup(geometry: &Geometry, setup: &Setup) -> Result<Self, SetupError> {
        setup.check_players(geometry)?;
        let mut position = Self::initial(geometry);
        position.side_to_move = setup.side_to_move;
        position.walls_left[..setup.walls_left.len()].copy_from_slice(&setup.walls_left);
        position.place_pawns(geometry, &setup.pawns)?;
        position.place_walls(geometry, Orientation::Horizontal, &setup.horizontal_walls)?;
        position.place_walls(geometry, Orientation::Vertical, &setup.vertical_walls)?;
        position.check_routes(geometry)?;
        Ok(position)
    }

    fn place_pawns(&mut self, geometry: &Geometry, pawns: &[u8]) -> Result<(), SetupError> {
        for (player, &square) in pawns.iter().enumerate() {
            if usize::from(square) >= geometry.square_count() {
                return Err(SetupError::PawnOutsideBoard);
            }
            if pawns[..player].contains(&square) {
                return Err(SetupError::PawnsShareSquare);
            }
            self.pawns[player] = square;
        }
        Ok(())
    }

    fn place_walls(&mut self, geometry: &Geometry, orientation: Orientation, anchors: &[u8]) -> Result<(), SetupError> {
        for &anchor in anchors {
            let slot = geometry.find_slot(orientation, anchor).ok_or(SetupError::WallOutsideBoard)?;
            if self.walls.overlap(slot) {
                return Err(SetupError::WallsOverlap);
            }
            if self.walls.cross(slot) {
                return Err(SetupError::WallsCross);
            }
            self.walls.put(slot);
        }
        Ok(())
    }

    fn check_routes(&self, geometry: &Geometry) -> Result<(), SetupError> {
        (0..geometry.player_count())
            .find(|&player| self.shortest_route(geometry, player).is_none())
            .map_or(Ok(()), |player| Err(SetupError::RouteClosed(player)))
    }
}

impl Setup {
    fn check_players(&self, geometry: &Geometry) -> Result<(), SetupError> {
        let players = geometry.player_count();
        if self.pawns.len() != players || self.walls_left.len() != players {
            return Err(SetupError::PlayerCount);
        }
        if usize::from(self.side_to_move) >= players {
            return Err(SetupError::SideToMove);
        }
        if self.walls_left.iter().any(|&count| count > geometry.rules.walls_per_player) {
            return Err(SetupError::TooManyWallsLeft);
        }
        Ok(())
    }
}
