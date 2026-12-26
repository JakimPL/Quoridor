use std::sync::Arc;

use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;

use crate::board::Orientation;
use crate::geometry::Geometry;
use crate::neural::{Frame, Frames};
use crate::rules::Rules;

#[pyclass(frozen, module = "quoridor._engine")]
pub struct Variant {
    pub geometry: Arc<Geometry>,
}

#[pymethods]
impl Variant {
    #[new]
    #[pyo3(signature = (*, width, height, walls_per_player, wall_length, players, repetition_limit, move_limit))]
    fn new(
        width: u8,
        height: u8,
        walls_per_player: u8,
        wall_length: u8,
        players: u8,
        repetition_limit: Option<u8>,
        move_limit: Option<u16>,
    ) -> PyResult<Self> {
        let rules = Rules { width, height, walls_per_player, wall_length, players, repetition_limit, move_limit };
        let geometry = Geometry::new(rules).map_err(|error| PyValueError::new_err(error.to_string()))?;
        Ok(Self { geometry: Arc::new(geometry) })
    }

    #[getter]
    fn action_count(&self) -> usize {
        self.geometry.action_count()
    }

    fn mirrored_actions(&self) -> Vec<usize> {
        let mirror = Frame { flips_rows: false, flips_columns: true };
        Frames::new(&self.geometry).action_indices(mirror).to_vec()
    }

    fn wall_slots(&self) -> Vec<(bool, u8)> {
        self.geometry.slots.iter().map(|slot| (slot.orientation == Orientation::Horizontal, slot.anchor)).collect()
    }
}
