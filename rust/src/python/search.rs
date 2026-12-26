use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;

use super::game::Game;
use crate::geometry::Geometry;
use crate::search::{Line, RaceEvaluator, RaceWeights, Search as EngineSearch, SearchSettings};

pub type LineParts = (Vec<usize>, f32, f32);

#[pyclass(module = "quoridor._engine")]
pub struct Search {
    search: EngineSearch<RaceEvaluator>,
}

#[pymethods]
impl Search {
    #[new]
    #[pyo3(signature = (game, *, breadth))]
    fn new(game: &Game, breadth: f32) -> PyResult<Self> {
        let evaluator = RaceEvaluator::new(RaceWeights::TUNED);
        let settings = SearchSettings::TUNED_FOR_PLAY.with_breadth(breadth);
        EngineSearch::new(game.game.clone(), evaluator, settings)
            .map(|search| Self { search })
            .map_err(|error| PyValueError::new_err(error.to_string()))
    }

    #[getter]
    fn simulations(&self) -> usize {
        self.search.simulations()
    }

    fn run(&mut self, py: Python<'_>, simulations: usize) {
        py.detach(|| self.search.run(simulations));
    }

    fn best_lines(&self, count: usize, longest: usize) -> Vec<LineParts> {
        let geometry = self.search.geometry();
        self.search.best_lines(count, longest).into_iter().map(|line| line_parts(geometry, line)).collect()
    }
}

pub fn line_parts(geometry: &Geometry, line: Line) -> LineParts {
    let actions = line.actions.into_iter().map(|action| geometry.action_index(action)).collect();
    (actions, line.chance_to_win, line.visit_share)
}
