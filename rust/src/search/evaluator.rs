use crate::action::Action;
use crate::geometry::Geometry;
use crate::position::Position;

#[derive(Clone, Debug)]
pub struct Evaluation {
    pub value_for_mover: f32,
    pub priors: Vec<(Action, f32)>,
}

impl Evaluation {
    pub fn from_weights(value_for_mover: f32, mut weights: Vec<(Action, f32)>) -> Self {
        let total: f32 = weights.iter().map(|&(_, weight)| weight).sum();
        weights.iter_mut().for_each(|(_, weight)| *weight /= total);
        Self { value_for_mover, priors: weights }
    }

    pub fn widened(mut self, breadth: f32) -> Self {
        let even_share = 1.0 / self.priors.len() as f32;
        self.priors.iter_mut().for_each(|(_, prior)| *prior += breadth * (even_share - *prior));
        self
    }
}

pub trait Evaluator {
    fn evaluate(&self, geometry: &Geometry, position: &Position) -> Evaluation;
}
