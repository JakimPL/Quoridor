use super::{Evaluation, Evaluator};
use crate::action::Action;
use crate::board::{Route, WallSlot};
use crate::geometry::Geometry;
use crate::position::Position;

const TEMPO: f32 = 0.5;
const STEPS_PER_SPARE_WALL: f32 = 0.4;
const LEAD_SCALE: f32 = 0.3;
const LEAD_SCALE_WITHOUT_ANSWER: f32 = 1.5;
const GAIN_SHARPNESS: f32 = 1.2;
const WALL_COST: f32 = 0.8;
const IDLE_WALL_WEIGHT: f32 = 0.02;

#[derive(Clone, Copy, Debug, Default)]
pub struct RaceEvaluator;

impl Evaluator for RaceEvaluator {
    fn evaluate(&self, geometry: &Geometry, position: &Position) -> Evaluation {
        let race = Race::new(geometry, position);
        let weights =
            position.legal_actions(geometry).into_iter().map(|action| (action, race.weight(action))).collect();
        Evaluation::from_weights(race.value_for_mover(), weights)
    }
}

struct Race<'a> {
    geometry: &'a Geometry,
    position: &'a Position,
    mover: usize,
    opponent: usize,
    routes: [Route; 2],
}

impl<'a> Race<'a> {
    fn new(geometry: &'a Geometry, position: &'a Position) -> Self {
        let mover = position.side_to_move();
        let routes = [0, 1].map(|player| route(geometry, position, player));
        Self { geometry, position, mover, opponent: 1 - mover, routes }
    }

    fn value_for_mover(&self) -> f32 {
        let lead = self.length(self.opponent) - self.length(self.mover) + TEMPO;
        let spare_walls = self.walls_left(self.mover) - self.walls_left(self.opponent);
        let trailing = if lead > 0.0 { self.opponent } else { self.mover };
        if self.walls_left(trailing) == 0.0 {
            (lead * LEAD_SCALE_WITHOUT_ANSWER).tanh()
        } else {
            ((lead + spare_walls * STEPS_PER_SPARE_WALL) * LEAD_SCALE).tanh()
        }
    }

    fn weight(&self, action: Action) -> f32 {
        match action {
            Action::Pawn(_) => (self.steps_saved_by(action) * GAIN_SHARPNESS).exp(),
            Action::Wall(slot) => self.wall_weight(action, self.geometry.slot(slot)),
        }
    }

    fn steps_saved_by(&self, action: Action) -> f32 {
        let next = self.position.after(self.geometry, action);
        self.length(self.mover) - f32::from(route(self.geometry, &next, self.mover).length)
    }

    fn wall_weight(&self, action: Action, slot: &WallSlot) -> f32 {
        if !self.routes[self.opponent].is_cut_by(slot) {
            return IDLE_WALL_WEIGHT;
        }
        let next = self.position.after(self.geometry, action);
        let gain = self.detour(&next, self.opponent) - self.detour(&next, self.mover);
        if gain > 0.0 { ((gain - WALL_COST) * GAIN_SHARPNESS).exp() } else { IDLE_WALL_WEIGHT }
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
