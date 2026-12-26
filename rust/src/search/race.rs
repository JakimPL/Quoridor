use super::{Evaluation, Evaluator};
use crate::action::Action;
use crate::board::{Route, WallSlot};
use crate::geometry::Geometry;
use crate::position::Position;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct RaceWeights {
    pub tempo: f32,
    pub steps_per_spare_wall: f32,
    pub certainty_per_step: f32,
    pub certainty_per_step_without_answer: f32,
    pub preference_per_step: f32,
    pub wall_cost: f32,
    pub idle_wall: f32,
}

impl RaceWeights {
    pub const TUNED: Self = Self {
        tempo: 0.5,
        steps_per_spare_wall: 0.8,
        certainty_per_step: 0.15,
        certainty_per_step_without_answer: 1.5,
        preference_per_step: 1.2,
        wall_cost: 2.0,
        idle_wall: 0.02,
    };
}

#[derive(Clone, Copy, Debug)]
pub struct RaceEvaluator {
    weights: RaceWeights,
}

impl RaceEvaluator {
    pub fn new(weights: RaceWeights) -> Self {
        Self { weights }
    }
}

impl Evaluator for RaceEvaluator {
    fn evaluate(&self, geometry: &Geometry, position: &Position) -> Evaluation {
        let race = Race::new(geometry, position, &self.weights);
        let preferences =
            position.legal_actions(geometry).into_iter().map(|action| (action, race.preference(action))).collect();
        Evaluation::from_weights(race.value_for_mover(), preferences)
    }
}

struct Race<'a> {
    geometry: &'a Geometry,
    position: &'a Position,
    weights: &'a RaceWeights,
    mover: usize,
    opponent: usize,
    routes: [Route; 2],
}

impl<'a> Race<'a> {
    fn new(geometry: &'a Geometry, position: &'a Position, weights: &'a RaceWeights) -> Self {
        let mover = position.side_to_move();
        let routes = [0, 1].map(|player| route(geometry, position, player));
        Self { geometry, position, weights, mover, opponent: 1 - mover, routes }
    }

    fn value_for_mover(&self) -> f32 {
        let lead = self.length(self.opponent) - self.length(self.mover) + self.weights.tempo;
        let spare_walls = self.walls_left(self.mover) - self.walls_left(self.opponent);
        let trailing = if lead > 0.0 { self.opponent } else { self.mover };
        if self.walls_left(trailing) == 0.0 {
            (lead * self.weights.certainty_per_step_without_answer).tanh()
        } else {
            ((lead + spare_walls * self.weights.steps_per_spare_wall) * self.weights.certainty_per_step).tanh()
        }
    }

    fn preference(&self, action: Action) -> f32 {
        match action {
            Action::Pawn(_) => (self.steps_saved_by(action) * self.weights.preference_per_step).exp(),
            Action::Wall(slot) => self.wall_preference(action, self.geometry.slot(slot)),
        }
    }

    fn steps_saved_by(&self, action: Action) -> f32 {
        let next = self.position.after(self.geometry, action);
        self.length(self.mover) - f32::from(route(self.geometry, &next, self.mover).length)
    }

    fn wall_preference(&self, action: Action, slot: &WallSlot) -> f32 {
        if !self.routes[self.opponent].is_cut_by(slot) {
            return self.weights.idle_wall;
        }
        let next = self.position.after(self.geometry, action);
        let gain = self.detour(&next, self.opponent) - self.detour(&next, self.mover);
        if gain > 0.0 {
            ((gain - self.weights.wall_cost) * self.weights.preference_per_step).exp()
        } else {
            self.weights.idle_wall
        }
    }

    fn detour(&self, next: &Position, player: usize) -> f32 {
        f32::from(route(self.geometry, next, player).length) - self.length(player)
    }

    fn length(&self, player: usize) -> f32 {
        f32::from(self.routes[player].length)
    }

    fn walls_left(&self, player: usize) -> f32 {
        f32::from(self.position.walls_left(player))
    }
}

fn route(geometry: &Geometry, position: &Position, player: usize) -> Route {
    position.shortest_route(geometry, player).expect("the route rule gives every player a route")
}
