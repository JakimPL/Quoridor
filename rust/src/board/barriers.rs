use super::{Direction, Grooves, WallSlot};
use crate::bits::{SquareSet, members, singleton};
use crate::rules::MAXIMUM_SQUARES;

pub const UNREACHABLE: u8 = u8::MAX;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Barriers {
    width: u8,
    closed: Grooves,
}

impl Barriers {
    pub fn new(width: u8, closed: Grooves) -> Self {
        Self { width, closed }
    }

    #[inline]
    pub fn closed(&self) -> &Grooves {
        &self.closed
    }

    #[inline]
    pub fn with(mut self, slot: &WallSlot) -> Self {
        self.closed.add(slot.orientation, slot.grooves);
        self
    }

    #[inline]
    pub fn advance(&self, squares: SquareSet, direction: Direction) -> SquareSet {
        match direction {
            Direction::North => (squares & !self.closed.horizontal) << self.width,
            Direction::South => (squares >> self.width) & !self.closed.horizontal,
            Direction::East => (squares & !self.closed.vertical) << 1,
            Direction::West => (squares >> 1) & !self.closed.vertical,
        }
    }

    #[inline]
    pub fn neighbors(&self, squares: SquareSet) -> SquareSet {
        Direction::ALL.into_iter().fold(0, |joined, direction| joined | self.advance(squares, direction))
    }

    #[inline]
    pub fn connects(&self, start: u8, goal: SquareSet) -> bool {
        let mut reached = singleton(start);
        while reached & goal == 0 {
            let extended = reached | self.neighbors(reached);
            if extended == reached {
                return false;
            }
            reached = extended;
        }
        true
    }

    pub fn distances(&self, goal: SquareSet) -> [u8; MAXIMUM_SQUARES] {
        let mut distances = [UNREACHABLE; MAXIMUM_SQUARES];
        let mut reached = goal;
        let mut frontier = goal;
        let mut distance = 0;
        while frontier != 0 {
            members(frontier).for_each(|square| distances[usize::from(square)] = distance);
            frontier = self.neighbors(frontier) & !reached;
            reached |= frontier;
            distance += 1;
        }
        distances
    }
}
