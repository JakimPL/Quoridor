use std::ops::Range;

use super::{Board, Orientation, WallSlot};
use crate::bits::{SquareSet, singleton, union};

#[derive(Clone, Copy, Debug)]
pub struct GrooveLine {
    pub orientation: Orientation,
    pub square_count: u8,
    first_square: u8,
    stride: u8,
}

impl GrooveLine {
    pub fn above_row(board: &Board, row: u8) -> Self {
        Self {
            orientation: Orientation::Horizontal,
            square_count: board.width,
            first_square: board.square(0, row),
            stride: 1,
        }
    }

    pub fn right_of_column(board: &Board, column: u8) -> Self {
        Self {
            orientation: Orientation::Vertical,
            square_count: board.height,
            first_square: board.square(column, 0),
            stride: board.width,
        }
    }

    pub fn wall_slots(self, wall_length: u8) -> impl Iterator<Item = WallSlot> {
        (0..=self.square_count - wall_length).map(move |start| WallSlot::new(&self, start..start + wall_length))
    }

    pub fn square(&self, offset: u8) -> u8 {
        self.first_square + offset * self.stride
    }

    pub fn squares(&self, offsets: Range<u8>) -> SquareSet {
        union(offsets.map(|offset| singleton(self.square(offset))))
    }

    pub fn last_corner(&self) -> u8 {
        self.square_count - 2
    }
}
