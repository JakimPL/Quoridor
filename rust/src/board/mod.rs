mod barriers;
mod direction;
mod groove_line;
mod grooves;
mod route;
mod wall_slot;

pub use barriers::{Barriers, UNREACHABLE};
pub use direction::Direction;
pub use grooves::{Grooves, Orientation};
pub use route::Route;
pub use wall_slot::WallSlot;

use crate::bits::{SquareSet, singleton, union};
use groove_line::GrooveLine;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Board {
    pub width: u8,
    pub height: u8,
}

impl Board {
    pub fn square_count(&self) -> usize {
        usize::from(self.width) * usize::from(self.height)
    }

    pub fn square(&self, column: u8, row: u8) -> u8 {
        row * self.width + column
    }

    pub fn row(&self, row: u8) -> SquareSet {
        union((0..self.width).map(|column| singleton(self.square(column, row))))
    }

    pub fn column(&self, column: u8) -> SquareSet {
        union((0..self.height).map(|row| singleton(self.square(column, row))))
    }

    pub fn edges(&self) -> Barriers {
        let closed = Grooves { horizontal: self.row(self.height - 1), vertical: self.column(self.width - 1) };
        Barriers::new(self.width, closed)
    }

    pub fn wall_slots(&self, wall_length: u8) -> Vec<WallSlot> {
        let mut slots: Vec<WallSlot> = self.groove_lines().flat_map(|line| line.wall_slots(wall_length)).collect();
        slots.sort_by_key(|slot| (slot.orientation, slot.anchor));
        slots
    }

    fn groove_lines(&self) -> impl Iterator<Item = GrooveLine> {
        let horizontal = (0..self.height - 1).map(|row| GrooveLine::above_row(self, row));
        let vertical = (0..self.width - 1).map(|column| GrooveLine::right_of_column(self, column));
        horizontal.chain(vertical)
    }
}
