use numpy::{PyArray4, PyReadonlyArray1, PyReadonlyArray2};
use pyo3::exceptions::{PyRuntimeError, PyValueError};
use pyo3::prelude::*;
use rayon::prelude::*;

use super::arrays::to_plane_array;
use super::variant::Variant;
use crate::geometry::Geometry;
use crate::neural::{Frame, PACKED_LENGTH, PLANE_COUNT, PackedPosition, unpack, write_planes};
use crate::position::SetupError;

#[pyfunction]
pub fn limit_threads(count: usize) -> PyResult<()> {
    rayon::ThreadPoolBuilder::new()
        .num_threads(count)
        .build_global()
        .map_err(|error| PyRuntimeError::new_err(error.to_string()))
}

#[pyfunction]
pub fn encode_positions<'py>(
    py: Python<'py>,
    variant: &Variant,
    packed: PyReadonlyArray2<'py, u8>,
    is_mirrored: PyReadonlyArray1<'py, bool>,
) -> PyResult<Bound<'py, PyArray4<f32>>> {
    let (packed, is_mirrored) = (packed.as_slice()?, is_mirrored.as_slice()?);
    let count = is_mirrored.len();
    if packed.len() != count * PACKED_LENGTH {
        return Err(PyValueError::new_err("there must be one mirror choice per packed position"));
    }
    let geometry = &variant.geometry;
    let mut planes = vec![0.0; count * PLANE_COUNT * geometry.square_count()];
    py.detach(|| write_packed_batch(geometry, packed, is_mirrored, &mut planes))
        .map_err(|error| PyValueError::new_err(error.to_string()))?;
    to_plane_array(py, geometry, count, planes)
}

fn write_packed_batch(
    geometry: &Geometry,
    packed: &[u8],
    is_mirrored: &[bool],
    planes: &mut [f32],
) -> Result<(), SetupError> {
    planes
        .par_chunks_exact_mut(PLANE_COUNT * geometry.square_count())
        .zip(packed.par_chunks_exact(PACKED_LENGTH))
        .zip(is_mirrored)
        .try_for_each(|((output, bytes), &is_mirrored)| {
            let mut whole: PackedPosition = [0; PACKED_LENGTH];
            whole.copy_from_slice(bytes);
            let position = unpack(geometry, &whole)?;
            write_planes(geometry, &position, Frame::of_mover(&position, is_mirrored), output);
            Ok(())
        })
}
