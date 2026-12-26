use numpy::ndarray::{Array2, Array4};
use numpy::{PyArray2, PyArray4, PyReadonlyArray1, PyReadonlyArray2, ToPyArray};
use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;

use crate::geometry::Geometry;
use crate::neural::{PACKED_LENGTH, PLANE_COUNT, pack, write_batch};
use crate::position::Position;

pub fn planes_of<'py>(
    py: Python<'py>,
    geometry: &Geometry,
    positions: &[Position],
) -> PyResult<Bound<'py, PyArray4<f32>>> {
    let mut planes = vec![0.0; positions.len() * PLANE_COUNT * geometry.square_count()];
    py.detach(|| write_batch(geometry, positions, &mut planes));
    to_plane_array(py, geometry, positions.len(), planes)
}

pub fn to_plane_array<'py>(
    py: Python<'py>,
    geometry: &Geometry,
    count: usize,
    planes: Vec<f32>,
) -> PyResult<Bound<'py, PyArray4<f32>>> {
    let shape = (count, PLANE_COUNT, usize::from(geometry.rules.height), usize::from(geometry.rules.width));
    let array = Array4::from_shape_vec(shape, planes).map_err(|error| PyValueError::new_err(error.to_string()))?;
    Ok(array.to_pyarray(py))
}

pub fn packed_array<'py>(
    py: Python<'py>,
    positions: impl Iterator<Item = Position>,
) -> PyResult<Bound<'py, PyArray2<u8>>> {
    let bytes: Vec<u8> = positions.flat_map(|position| pack(&position)).collect();
    let array = Array2::from_shape_vec((bytes.len() / PACKED_LENGTH, PACKED_LENGTH), bytes)
        .map_err(|error| PyValueError::new_err(error.to_string()))?;
    Ok(array.to_pyarray(py))
}

pub struct NetworkAnswers<'a> {
    pub logits: &'a [f32],
    pub values: &'a [f32],
}

impl<'a> NetworkAnswers<'a> {
    pub fn check(
        geometry: &Geometry,
        logits: &'a PyReadonlyArray2<'_, f32>,
        values: &'a PyReadonlyArray1<'_, f32>,
    ) -> PyResult<Self> {
        let expected = [values.as_array().len(), geometry.action_count()];
        if logits.as_array().shape() != expected {
            return Err(PyValueError::new_err("there must be one value and one row of logits per position"));
        }
        Ok(Self { logits: logits.as_slice()?, values: values.as_slice()? })
    }
}
