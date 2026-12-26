use super::{Frame, Frames};
use crate::geometry::Geometry;
use crate::position::Position;
use crate::search::Evaluation;

pub fn evaluation_from_logits(
    geometry: &Geometry,
    frames: &Frames,
    position: &Position,
    logits: &[f32],
    value_for_mover: f32,
) -> Evaluation {
    let seen_indices = frames.action_indices(Frame::of_mover(position, false));
    let logit_of = |action| logits[seen_indices[geometry.action_index(action)]];
    let actions = position.legal_actions(geometry);
    let highest = actions.iter().map(|&action| logit_of(action)).fold(f32::NEG_INFINITY, f32::max);
    let weights = actions.into_iter().map(|action| (action, (logit_of(action) - highest).exp())).collect();
    Evaluation::from_weights(value_for_mover, weights)
}
