use crate::action::Action;
use crate::board::{Board, Orientation};
use crate::geometry::Geometry;
use crate::position::Position;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Frame {
    pub flips_rows: bool,
    pub flips_columns: bool,
}

impl Frame {
    pub const ALL: [Self; 4] = [
        Self { flips_rows: false, flips_columns: false },
        Self { flips_rows: false, flips_columns: true },
        Self { flips_rows: true, flips_columns: false },
        Self { flips_rows: true, flips_columns: true },
    ];

    pub fn of_mover(position: &Position, is_mirrored: bool) -> Self {
        Self { flips_rows: position.side_to_move() == 1, flips_columns: is_mirrored }
    }

    pub fn square(&self, board: &Board, square: u8) -> u8 {
        self.place(board, square, board.width - 1, board.height - 1)
    }

    pub fn wall_anchor(&self, board: &Board, orientation: Orientation, anchor: u8, wall_length: u8) -> u8 {
        match orientation {
            Orientation::Horizontal => self.place(board, anchor, board.width - wall_length, board.height - 2),
            Orientation::Vertical => self.place(board, anchor, board.width - 2, board.height - wall_length),
        }
    }

    fn place(&self, board: &Board, index: u8, last_column: u8, last_row: u8) -> u8 {
        let (column, row) = (index % board.width, index / board.width);
        let column = if self.flips_columns { last_column - column } else { column };
        let row = if self.flips_rows { last_row - row } else { row };
        board.square(column, row)
    }

    fn number(&self) -> usize {
        2 * usize::from(self.flips_rows) + usize::from(self.flips_columns)
    }
}

#[derive(Clone, Debug)]
pub struct Frames {
    action_indices: [Vec<usize>; 4],
}

impl Frames {
    pub fn new(geometry: &Geometry) -> Self {
        Self { action_indices: Frame::ALL.map(|frame| action_indices_in(geometry, frame)) }
    }

    pub fn action_indices(&self, frame: Frame) -> &[usize] {
        &self.action_indices[frame.number()]
    }
}

fn action_indices_in(geometry: &Geometry, frame: Frame) -> Vec<usize> {
    let board = geometry.rules.board();
    (0..geometry.action_count())
        .filter_map(|index| geometry.action_at(index))
        .map(|action| match action {
            Action::Pawn(square) => usize::from(frame.square(&board, square)),
            Action::Wall(slot) => wall_index_in(geometry, frame, slot),
        })
        .collect()
}

fn wall_index_in(geometry: &Geometry, frame: Frame, slot: u16) -> usize {
    let slot = geometry.slot(slot);
    let anchor = frame.wall_anchor(&geometry.rules.board(), slot.orientation, slot.anchor, geometry.rules.wall_length);
    let seen = geometry
        .slots
        .iter()
        .position(|other| other.orientation == slot.orientation && other.anchor == anchor)
        .expect("flipping the board maps every wall slot onto a wall slot");
    geometry.square_count() + seen
}
