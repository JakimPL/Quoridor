use std::mem;
use std::sync::Arc;

use rand::SeedableRng;
use rand::rngs::SmallRng;
use rayon::prelude::*;

use super::game_in_progress::GameInProgress;
use super::{FinishedGame, SelfPlaySettings};
use crate::game::Game;
use crate::geometry::Geometry;
use crate::neural::{Frames, read_batch};
use crate::position::Position;
use crate::search::{Evaluation, Evaluator, SearchError, TreeWalk};

pub struct SelfPlay {
    geometry: Arc<Geometry>,
    frames: Frames,
    settings: SelfPlaySettings,
    new_game: Game,
    games: Vec<GameInProgress>,
    finished: Vec<FinishedGame>,
}

impl SelfPlay {
    pub fn new(geometry: Arc<Geometry>, settings: SelfPlaySettings, seed: u64) -> Result<Self, SearchError> {
        let new_game = Game::new(Arc::clone(&geometry));
        TreeWalk::new(new_game.clone(), settings.search)?;
        let games = (0..settings.parallel_games as u64)
            .map(|number| {
                let random = SmallRng::seed_from_u64(seed.wrapping_mul(settings.parallel_games as u64) + number);
                GameInProgress::new(new_game.clone(), &settings, random)
            })
            .collect();
        Ok(Self { frames: Frames::new(&geometry), geometry, settings, new_game, games, finished: Vec::new() })
    }

    pub fn geometry(&self) -> &Geometry {
        &self.geometry
    }

    pub fn frames(&self) -> &Frames {
        &self.frames
    }

    pub fn gather(&mut self) -> Vec<Position> {
        let (settings, new_game) = (&self.settings, &self.new_game);
        let finished: Vec<FinishedGame> =
            self.games.par_iter_mut().flat_map_iter(|game| game.advance_until_waiting(settings, new_game)).collect();
        self.finished.extend(finished);
        self.waiting_positions()
    }

    pub fn provide(&mut self, logits: &[f32], values: &[f32]) {
        let evaluations = read_batch(&self.geometry, &self.frames, &self.waiting_positions(), logits, values);
        self.resolve(evaluations);
    }

    pub fn provide_from(&mut self, evaluator: &(impl Evaluator + Sync)) {
        let geometry = &self.geometry;
        let evaluations =
            self.waiting_positions().par_iter().map(|position| evaluator.evaluate(geometry, position)).collect();
        self.resolve(evaluations);
    }

    pub fn finished_count(&self) -> usize {
        self.finished.len()
    }

    pub fn take_finished(&mut self) -> Vec<FinishedGame> {
        mem::take(&mut self.finished)
    }

    fn resolve(&mut self, evaluations: Vec<Evaluation>) {
        let mut evaluations = evaluations.into_iter();
        for game in &mut self.games {
            let count = game.search().waiting_count();
            game.resolve(evaluations.by_ref().take(count), &self.settings);
        }
    }

    fn waiting_positions(&self) -> Vec<Position> {
        self.games.iter().flat_map(|game| game.search().waiting_positions()).copied().collect()
    }
}
