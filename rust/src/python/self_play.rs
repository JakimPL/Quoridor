use std::sync::Arc;

use numpy::ndarray::Array2;
use numpy::{PyArray1, PyArray2, PyArray4, PyReadonlyArray1, PyReadonlyArray2, ToPyArray};
use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;

use super::arrays::{NetworkAnswers, packed_array, planes_of};
use super::variant::Variant;
use crate::game::Outcome;
use crate::neural::Frame;
use crate::search::{RaceEvaluator, RaceWeights, SearchSettings};
use crate::self_play::{FinishedGame, SelfPlay as EngineSelfPlay, SelfPlaySettings, Turn};

#[pyclass(module = "quoridor._engine")]
pub struct SelfPlay {
    self_play: EngineSelfPlay,
}

#[pyclass(frozen, get_all, module = "quoridor._engine")]
pub struct SelfPlayRecord {
    positions: Py<PyArray2<u8>>,
    visit_shares: Py<PyArray2<f32>>,
    results: Py<PyArray1<f32>>,
    search_values: Py<PyArray1<f32>>,
    games: usize,
    moves: usize,
    wins: (usize, usize),
}

#[pymethods]
impl SelfPlay {
    #[new]
    #[pyo3(signature = (
        variant, *, parallel_games, waiting_per_game, full_simulations, quick_simulations, full_search_share,
        varied_moves, noise_share, noise_concentration, seed
    ))]
    #[allow(clippy::too_many_arguments)]
    fn new(
        variant: &Variant,
        parallel_games: usize,
        waiting_per_game: usize,
        full_simulations: usize,
        quick_simulations: usize,
        full_search_share: f32,
        varied_moves: usize,
        noise_share: f32,
        noise_concentration: f32,
        seed: u64,
    ) -> PyResult<Self> {
        let settings = SelfPlaySettings {
            parallel_games,
            waiting_per_game,
            full_simulations,
            quick_simulations,
            full_search_share,
            varied_moves,
            noise_share,
            noise_concentration,
            search: SearchSettings::TUNED_FOR_PLAY,
        };
        EngineSelfPlay::new(Arc::clone(&variant.geometry), settings, seed)
            .map(|self_play| Self { self_play })
            .map_err(|error| PyValueError::new_err(error.to_string()))
    }

    #[getter]
    fn finished_count(&self) -> usize {
        self.self_play.finished_count()
    }

    fn gather<'py>(&mut self, py: Python<'py>) -> PyResult<Bound<'py, PyArray4<f32>>> {
        let positions = py.detach(|| self.self_play.gather());
        planes_of(py, self.self_play.geometry(), &positions)
    }

    fn provide(
        &mut self,
        py: Python<'_>,
        logits: PyReadonlyArray2<'_, f32>,
        values: PyReadonlyArray1<'_, f32>,
    ) -> PyResult<()> {
        let answers = NetworkAnswers::check(self.self_play.geometry(), &logits, &values)?;
        py.detach(|| self.self_play.provide(answers.logits, answers.values));
        Ok(())
    }

    fn play_without_network(&mut self, py: Python<'_>, games: usize) {
        let evaluator = RaceEvaluator::new(RaceWeights::TUNED);
        py.detach(|| {
            while self.self_play.finished_count() < games {
                self.self_play.gather();
                self.self_play.provide_from(&evaluator);
            }
        });
    }

    fn take_record(&mut self, py: Python<'_>) -> PyResult<SelfPlayRecord> {
        let games = self.self_play.take_finished();
        let turns: Vec<(&FinishedGame, &Turn)> =
            games.iter().flat_map(|game| game.turns.iter().map(move |turn| (game, turn))).collect();
        let results: Vec<f32> = turns.iter().map(|(game, turn)| game.result_for_mover_of(turn)).collect();
        let search_values: Vec<f32> = turns.iter().map(|(_, turn)| turn.value_for_mover).collect();
        let wins = |player| games.iter().filter(|game| game.outcome == Outcome::Won(player)).count();
        Ok(SelfPlayRecord {
            positions: packed_array(py, turns.iter().map(|(_, turn)| turn.position))?.unbind(),
            visit_shares: self.visit_shares(&turns).to_pyarray(py).unbind(),
            results: results.to_pyarray(py).unbind(),
            search_values: search_values.to_pyarray(py).unbind(),
            games: games.len(),
            moves: games.iter().map(|game| game.moves_played).sum(),
            wins: (wins(0), wins(1)),
        })
    }
}

impl SelfPlay {
    fn visit_shares(&self, turns: &[(&FinishedGame, &Turn)]) -> Array2<f32> {
        let (geometry, frames) = (self.self_play.geometry(), self.self_play.frames());
        let mut shares = Array2::zeros((turns.len(), geometry.action_count()));
        for (mut row, (_, turn)) in shares.rows_mut().into_iter().zip(turns) {
            let seen_indices = frames.action_indices(Frame::of_mover(&turn.position, false));
            let total: u32 = turn.visits.iter().map(|&(_, count)| count).sum();
            for &(action, count) in &turn.visits {
                row[seen_indices[geometry.action_index(action)]] = count as f32 / total as f32;
            }
        }
        shares
    }
}
