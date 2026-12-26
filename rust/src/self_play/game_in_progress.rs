use std::mem;

use rand::distr::weighted::WeightedIndex;
use rand::rngs::SmallRng;
use rand::{Rng, RngExt};
use rand_distr::Distribution;

use super::noise::with_noise;
use super::{FinishedGame, SelfPlaySettings, Turn};
use crate::action::Action;
use crate::game::{Game, Outcome};
use crate::search::{Evaluation, PausableSearch};

pub struct GameInProgress {
    search: PausableSearch,
    is_full_search: bool,
    turns: Vec<Turn>,
    random: SmallRng,
}

impl GameInProgress {
    pub fn new(game: Game, settings: &SelfPlaySettings, mut random: SmallRng) -> Self {
        let is_full_search = wants_full_search(settings, &mut random);
        Self { search: start_search(game, settings), is_full_search, turns: Vec::new(), random }
    }

    pub fn search(&self) -> &PausableSearch {
        &self.search
    }

    pub fn advance_until_waiting(&mut self, settings: &SelfPlaySettings, new_game: &Game) -> Vec<FinishedGame> {
        let mut finished = Vec::new();
        loop {
            let simulations = self.simulations(settings);
            self.search.gather(simulations, settings.waiting_per_game);
            if !self.search.is_finished(simulations) {
                return finished;
            }
            finished.extend(self.finish_turn(settings, new_game));
        }
    }

    pub fn resolve(&mut self, evaluations: impl IntoIterator<Item = Evaluation>, settings: &SelfPlaySettings) {
        let adds_noise = self.is_full_search && self.search.is_waiting_for_root();
        let (share, concentration) = (settings.noise_share, settings.noise_concentration);
        let Self { search, random, .. } = self;
        search.resolve(evaluations.into_iter().map(|evaluation| {
            if adds_noise { with_noise(evaluation, share, concentration, random) } else { evaluation }
        }));
    }

    fn simulations(&self, settings: &SelfPlaySettings) -> usize {
        if self.is_full_search { settings.full_simulations } else { settings.quick_simulations }
    }

    fn finish_turn(&mut self, settings: &SelfPlaySettings, new_game: &Game) -> Option<FinishedGame> {
        let visits = self.search.walk().tree().root_visits();
        if self.is_full_search {
            self.turns.push(self.describe_turn(&visits));
        }
        let mut game = self.search.walk().game().clone();
        let is_varied = game.moves_played() < settings.varied_moves;
        game.play(choose_action(&visits, is_varied, &mut self.random)).expect("the search tries legal actions only");

        let finished = (game.outcome() != Outcome::Ongoing).then(|| FinishedGame {
            turns: mem::take(&mut self.turns),
            outcome: game.outcome(),
            moves_played: game.moves_played(),
        });
        let next_game = if finished.is_some() { new_game.clone() } else { game };
        self.search = start_search(next_game, settings);
        self.is_full_search = wants_full_search(settings, &mut self.random);
        finished
    }

    fn describe_turn(&self, visits: &[(Action, u32)]) -> Turn {
        let game = self.search.walk().game();
        Turn {
            position: *game.position(),
            visits: visits.to_vec(),
            value_for_mover: self.search.walk().tree().root_value(),
            moves_played: game.moves_played(),
        }
    }
}

fn start_search(game: Game, settings: &SelfPlaySettings) -> PausableSearch {
    PausableSearch::new(game, settings.search).expect("self-play searches ongoing games with two players")
}

fn wants_full_search(settings: &SelfPlaySettings, random: &mut impl Rng) -> bool {
    random.random::<f32>() < settings.full_search_share
}

fn choose_action(visits: &[(Action, u32)], is_varied: bool, random: &mut impl Rng) -> Action {
    if is_varied {
        let by_visits = WeightedIndex::new(visits.iter().map(|&(_, count)| count)).expect("the search tried an action");
        visits[by_visits.sample(random)].0
    } else {
        visits.iter().max_by_key(|&&(_, count)| count).expect("the search tried an action").0
    }
}
