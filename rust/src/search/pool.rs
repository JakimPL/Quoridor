use std::sync::Arc;

use rayon::prelude::*;

use super::{Line, PausableSearch, SearchError, SearchSettings};
use crate::game::Game;
use crate::geometry::Geometry;
use crate::neural::{Frames, read_batch};
use crate::position::Position;

pub struct SearchPool {
    geometry: Arc<Geometry>,
    frames: Frames,
    searches: Vec<PausableSearch>,
}

impl SearchPool {
    pub fn new(geometry: Arc<Geometry>, games: Vec<Game>, settings: SearchSettings) -> Result<Self, SearchError> {
        let searches = games.into_iter().map(|game| PausableSearch::new(game, settings)).collect::<Result<_, _>>()?;
        Ok(Self { frames: Frames::new(&geometry), geometry, searches })
    }

    pub fn geometry(&self) -> &Geometry {
        &self.geometry
    }

    pub fn is_finished(&self, simulations: usize) -> bool {
        self.searches.iter().all(|search| search.is_finished(simulations))
    }

    pub fn gather(&mut self, simulations: usize, most_waiting_each: usize) -> Vec<Position> {
        self.searches.par_iter_mut().for_each(|search| search.gather(simulations, most_waiting_each));
        self.waiting_positions()
    }

    pub fn provide(&mut self, logits: &[f32], values: &[f32]) {
        let positions = self.waiting_positions();
        let mut evaluations = read_batch(&self.geometry, &self.frames, &positions, logits, values).into_iter();
        for search in &mut self.searches {
            let count = search.waiting_count();
            search.resolve(evaluations.by_ref().take(count));
        }
    }

    pub fn best_lines(&self, search: usize, count: usize, longest: usize) -> Option<Vec<Line>> {
        self.searches.get(search).map(|search| search.walk().tree().best_lines(count, longest))
    }

    fn waiting_positions(&self) -> Vec<Position> {
        self.searches.iter().flat_map(PausableSearch::waiting_positions).copied().collect()
    }
}
