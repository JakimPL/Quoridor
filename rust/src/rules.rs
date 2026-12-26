use std::fmt;

use crate::board::Board;

pub const MAXIMUM_PLAYERS: usize = 4;
pub const MAXIMUM_SQUARES: usize = 128;
const MAXIMUM_WIDTH: u8 = 26;
const MINIMUM_WIDTH: u8 = 2;
const MINIMUM_WIDTH_FOR_FOUR: u8 = 3;
const MINIMUM_HEIGHT: u8 = 3;
const MINIMUM_REPETITION_LIMIT: u8 = 2;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Rules {
    pub width: u8,
    pub height: u8,
    pub walls_per_player: u8,
    pub wall_length: u8,
    pub players: u8,
    pub repetition_limit: Option<u8>,
    pub move_limit: Option<u16>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum RulesError {
    BoardTooSmall,
    BoardTooLarge,
    WallLength,
    PlayerCount,
    RepetitionLimit,
    MoveLimit,
}

impl fmt::Display for RulesError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(match self {
            Self::BoardTooSmall => "the board must have at least 2 columns and 3 rows, or 3 columns with four players",
            Self::BoardTooLarge => "the board must have at most 128 squares and 26 columns",
            Self::WallLength => "the wall length must be between 1 and the shorter side of the board",
            Self::PlayerCount => "the number of players must be 2 or 4",
            Self::RepetitionLimit => "the repetition limit must be at least 2",
            Self::MoveLimit => "the move limit must be at least 1",
        })
    }
}

impl std::error::Error for RulesError {}

impl Rules {
    pub fn board(&self) -> Board {
        Board { width: self.width, height: self.height }
    }

    pub fn validate(&self) -> Result<(), RulesError> {
        self.validate_board()?;
        self.validate_wall_length()?;
        self.validate_limits()
    }

    fn validate_board(&self) -> Result<(), RulesError> {
        let minimum_width = match self.players {
            2 => MINIMUM_WIDTH,
            4 => MINIMUM_WIDTH_FOR_FOUR,
            _ => return Err(RulesError::PlayerCount),
        };
        if self.width < minimum_width || self.height < MINIMUM_HEIGHT {
            return Err(RulesError::BoardTooSmall);
        }
        if self.width > MAXIMUM_WIDTH || self.board().square_count() > MAXIMUM_SQUARES {
            return Err(RulesError::BoardTooLarge);
        }
        Ok(())
    }

    fn validate_wall_length(&self) -> Result<(), RulesError> {
        let shorter_side = self.width.min(self.height);
        if (1..=shorter_side).contains(&self.wall_length) { Ok(()) } else { Err(RulesError::WallLength) }
    }

    fn validate_limits(&self) -> Result<(), RulesError> {
        if self.repetition_limit.is_some_and(|limit| limit < MINIMUM_REPETITION_LIMIT) {
            return Err(RulesError::RepetitionLimit);
        }
        if self.move_limit == Some(0) {
            return Err(RulesError::MoveLimit);
        }
        Ok(())
    }
}
