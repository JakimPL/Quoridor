use crate::bits::{SquareSet, singleton};
use crate::rules::MAXIMUM_SQUARES;

pub const UNREACHABLE: u8 = u8::MAX;

/// The grooves that stop movement, with the edges of the board included.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Barriers {
    pub width: u8,
    /// Squares whose upper side is closed.
    pub north: SquareSet,
    /// Squares whose right side is closed.
    pub east: SquareSet,
}

/// The grooves crossed by one shortest route.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Route {
    pub north: SquareSet,
    pub east: SquareSet,
    pub length: u8,
}

impl Barriers {
    /// Returns the squares connected to any square of the set, by one step.
    #[inline]
    pub fn neighbors(&self, set: SquareSet) -> SquareSet {
        let north = (set & !self.north) << self.width;
        let south = (set >> self.width) & !self.north;
        let east = (set & !self.east) << 1;
        let west = (set >> 1) & !self.east;
        north | south | east | west
    }

    /// Tells whether a chain of connected squares links the start to the goal.
    #[inline]
    pub fn reaches(&self, start: u8, goal: SquareSet) -> bool {
        let mut reached = singleton(start);
        loop {
            if reached & goal != 0 {
                return true;
            }
            let extended = reached | self.neighbors(reached);
            if extended == reached {
                return false;
            }
            reached = extended;
        }
    }

    /// Finds one shortest route from the start to the goal.
    pub fn shortest_route(&self, start: u8, goal: SquareSet) -> Option<Route> {
        let mut layers = [0; MAXIMUM_SQUARES];
        layers[0] = singleton(start);
        let mut reached = layers[0];
        let mut length = 0;
        while layers[length] & goal == 0 {
            let frontier = self.neighbors(layers[length]) & !reached;
            if frontier == 0 {
                return None;
            }
            reached |= frontier;
            length += 1;
            layers[length] = frontier;
        }

        let mut route = Route { length: length as u8, ..Route::default() };
        let arrivals = layers[length] & goal;
        let mut square = arrivals & arrivals.wrapping_neg();
        for layer in layers[..length].iter().rev() {
            square = self.step_back(square, *layer, &mut route);
        }
        Some(route)
    }

    /// Moves from a square to a connected square of the previous layer and records the groove.
    fn step_back(&self, square: SquareSet, layer: SquareSet, route: &mut Route) -> SquareSet {
        let below = (square >> self.width) & layer & !self.north;
        if below != 0 {
            route.north |= below;
            return below;
        }
        let left = (square >> 1) & layer & !self.east;
        if left != 0 {
            route.east |= left;
            return left;
        }
        let above = ((square & !self.north) << self.width) & layer;
        if above != 0 {
            route.north |= square;
            return above;
        }
        route.east |= square;
        ((square & !self.east) << 1) & layer
    }

    /// Returns the number of steps from every square to the goal, ignoring pawns.
    pub fn distances(&self, goal: SquareSet) -> [u8; MAXIMUM_SQUARES] {
        let mut distances = [UNREACHABLE; MAXIMUM_SQUARES];
        let mut frontier = goal;
        let mut reached = goal;
        let mut distance = 0;
        while frontier != 0 {
            for square in crate::bits::members(frontier) {
                distances[usize::from(square)] = distance;
            }
            frontier = self.neighbors(frontier) & !reached;
            reached |= frontier;
            distance += 1;
        }
        distances
    }
}
