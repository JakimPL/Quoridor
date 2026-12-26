use std::sync::Arc;

use numpy::{PyArray4, PyReadonlyArray1, PyReadonlyArray2};
use pyo3::exceptions::{PyIndexError, PyValueError};
use pyo3::prelude::*;

use super::arrays::{NetworkAnswers, planes_of};
use super::game::Game;
use super::search::{LineParts, line_parts};
use super::variant::Variant;
use crate::search::{SearchPool as EngineSearchPool, SearchSettings};

#[pyclass(module = "quoridor._engine")]
pub struct SearchPool {
    pool: EngineSearchPool,
}

#[pymethods]
impl SearchPool {
    #[new]
    #[pyo3(signature = (variant, games, *, breadth))]
    fn new(variant: &Variant, games: Vec<PyRef<'_, Game>>, breadth: f32) -> PyResult<Self> {
        let games = games.iter().map(|game| game.game.clone()).collect();
        let settings = SearchSettings::TUNED_FOR_PLAY.with_breadth(breadth);
        EngineSearchPool::new(Arc::clone(&variant.geometry), games, settings)
            .map(|pool| Self { pool })
            .map_err(|error| PyValueError::new_err(error.to_string()))
    }

    fn is_finished(&self, simulations: usize) -> bool {
        self.pool.is_finished(simulations)
    }

    fn gather<'py>(
        &mut self,
        py: Python<'py>,
        simulations: usize,
        most_waiting_each: usize,
    ) -> PyResult<Bound<'py, PyArray4<f32>>> {
        let positions = py.detach(|| self.pool.gather(simulations, most_waiting_each));
        planes_of(py, self.pool.geometry(), &positions)
    }

    fn provide(
        &mut self,
        py: Python<'_>,
        logits: PyReadonlyArray2<'_, f32>,
        values: PyReadonlyArray1<'_, f32>,
    ) -> PyResult<()> {
        let answers = NetworkAnswers::check(self.pool.geometry(), &logits, &values)?;
        py.detach(|| self.pool.provide(answers.logits, answers.values));
        Ok(())
    }

    fn best_lines(&self, search: usize, count: usize, longest: usize) -> PyResult<Vec<LineParts>> {
        let lines = self
            .pool
            .best_lines(search, count, longest)
            .ok_or_else(|| PyIndexError::new_err("the search must be one of the pool"))?;
        Ok(lines.into_iter().map(|line| line_parts(self.pool.geometry(), line)).collect())
    }
}
