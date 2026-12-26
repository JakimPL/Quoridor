use crate::bits::SquareSet;
use crate::board::Board;

#[derive(Clone, Copy, Debug)]
pub struct Seat {
    pub start: u8,
    pub goal: SquareSet,
}

impl Seat {
    pub fn arrange(board: &Board, players: u8) -> Vec<Self> {
        if players == 2 {
            vec![Self::bottom(board), Self::top(board)]
        } else {
            vec![Self::bottom(board), Self::left(board), Self::top(board), Self::right(board)]
        }
    }

    fn bottom(board: &Board) -> Self {
        Self { start: board.square(board.width / 2, 0), goal: board.row(board.height - 1) }
    }

    fn top(board: &Board) -> Self {
        Self { start: board.square(board.width / 2, board.height - 1), goal: board.row(0) }
    }

    fn left(board: &Board) -> Self {
        Self { start: board.square(0, board.height / 2), goal: board.column(board.width - 1) }
    }

    fn right(board: &Board) -> Self {
        Self { start: board.square(board.width - 1, board.height / 2), goal: board.column(0) }
    }
}
