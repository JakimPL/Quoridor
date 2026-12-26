use super::{Barriers, Direction, Grooves, WallSlot};
use crate::bits::{SquareSet, lowest_member, members, singleton};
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

impl Flood {
    fn arrival(&self, goal: SquareSet) -> SquareSet {
        lowest_member(self.layers[self.length] & goal)
    }
}

struct Step {
    from: SquareSet,
    to: SquareSet,
    direction: Direction,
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

    pub fn shortest_path(&self, start: u8, goal: SquareSet) -> Option<Vec<u8>> {
        let flood = self.flood(start, goal)?;
        let mut path: Vec<u8> = members(flood.arrival(goal)).collect();
        path.extend(self.steps_back(&flood, goal).flat_map(|step| members(step.to)));
        path.reverse();
        Some(path)
    }

    fn trace_back(&self, flood: &Flood, goal: SquareSet) -> Route {
        let mut crossed = Grooves::default();
        for step in self.steps_back(flood, goal) {
            crossed.add(step.direction.crossed_orientation(), step.from.min(step.to));
        }
        Route { crossed, length: flood.length as u8 }
    }

    fn steps_back(&self, flood: &Flood, goal: SquareSet) -> impl Iterator<Item = Step> {
        let mut square = flood.arrival(goal);
        flood.layers[..flood.length].iter().rev().map(move |&layer| {
            let step = self.step_into(layer, square);
            square = step.to;
            step
        })
    }

    fn step_into(&self, layer: SquareSet, from: SquareSet) -> Step {
        Direction::ALL
            .into_iter()
            .map(|direction| Step { from, to: self.advance(from, direction) & layer, direction })
            .find(|step| step.to != 0)
            .expect("every layer of a flood borders the layer before it")
    }
}
