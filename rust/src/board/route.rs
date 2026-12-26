use super::{Barriers, Direction, Grooves, WallSlot};
use crate::bits::{SquareSet, lowest_member, singleton};
use crate::rules::MAXIMUM_SQUARES;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Route {
    pub crossed: Grooves,
    pub length: u8,
}

impl Route {
    #[inline]
    pub fn is_cut_by(&self, slot: &WallSlot) -> bool {
        self.crossed.along(slot.orientation) & slot.grooves != 0
    }
}

struct Flood {
    layers: [SquareSet; MAXIMUM_SQUARES],
    length: usize,
}

impl Barriers {
    pub fn shortest_route(&self, start: u8, goal: SquareSet) -> Option<Route> {
        self.flood(start, goal).map(|flood| self.trace_back(&flood, goal))
    }

    fn flood(&self, start: u8, goal: SquareSet) -> Option<Flood> {
        let mut flood = Flood { layers: [0; MAXIMUM_SQUARES], length: 0 };
        let mut frontier = singleton(start);
        let mut reached = frontier;
        flood.layers[0] = frontier;
        while frontier & goal == 0 {
            frontier = self.neighbors(frontier) & !reached;
            if frontier == 0 {
                return None;
            }
            reached |= frontier;
            flood.length += 1;
            flood.layers[flood.length] = frontier;
        }
        Some(flood)
    }

    fn trace_back(&self, flood: &Flood, goal: SquareSet) -> Route {
        let mut crossed = Grooves::default();
        let mut square = lowest_member(flood.layers[flood.length] & goal);
        for &layer in flood.layers[..flood.length].iter().rev() {
            square = self.step_back(square, layer, &mut crossed);
        }
        Route { crossed, length: flood.length as u8 }
    }

    fn step_back(&self, square: SquareSet, layer: SquareSet, crossed: &mut Grooves) -> SquareSet {
        for direction in Direction::ALL {
            let previous = self.advance(square, direction) & layer;
            if previous != 0 {
                crossed.add(direction.crossed_orientation(), square.min(previous));
                return previous;
            }
        }
        unreachable!("every layer of a flood borders the layer before it")
    }
}
