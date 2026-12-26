use rayon::prelude::*;

use super::{Frame, Frames, PLANE_COUNT, evaluation_from_logits, write_planes};
use crate::geometry::Geometry;
use crate::position::Position;
use crate::search::Evaluation;

pub fn write_batch(geometry: &Geometry, positions: &[Position], output: &mut [f32]) {
    output
        .par_chunks_exact_mut(PLANE_COUNT * geometry.square_count())
        .zip(positions)
        .for_each(|(planes, position)| write_planes(geometry, position, Frame::of_mover(position, false), planes));
}

pub fn read_batch(
    geometry: &Geometry,
    frames: &Frames,
    positions: &[Position],
    logits: &[f32],
    values: &[f32],
) -> Vec<Evaluation> {
    logits
        .par_chunks_exact(geometry.action_count())
        .zip(values)
        .zip(positions)
        .map(|((logits, &value), position)| evaluation_from_logits(geometry, frames, position, logits, value))
        .collect()
}
