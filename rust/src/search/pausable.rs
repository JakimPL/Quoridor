use super::{Evaluation, Leaf, SearchError, SearchSettings, TreeWalk, Visit};
use crate::game::Game;
use crate::position::Position;

#[derive(Clone, Debug)]
pub struct PausableSearch {
    walk: TreeWalk,
    waiting: Vec<Leaf>,
    simulations: usize,
}

impl PausableSearch {
    pub fn new(game: Game, settings: SearchSettings) -> Result<Self, SearchError> {
        Ok(Self { walk: TreeWalk::new(game, settings)?, waiting: Vec::new(), simulations: 0 })
    }

    pub fn walk(&self) -> &TreeWalk {
        &self.walk
    }

    pub fn into_game(self) -> Game {
        self.walk.into_game()
    }

    pub fn simulations(&self) -> usize {
        self.simulations
    }

    pub fn is_finished(&self, simulations: usize) -> bool {
        self.simulations >= simulations && self.waiting.is_empty()
    }

    pub fn is_waiting_for_root(&self) -> bool {
        self.waiting.first().is_some_and(Leaf::is_root)
    }

    pub fn waiting_positions(&self) -> impl Iterator<Item = &Position> {
        self.waiting.iter().map(|leaf| &leaf.position)
    }

    pub fn waiting_count(&self) -> usize {
        self.waiting.len()
    }

    pub fn gather(&mut self, simulations: usize, most_waiting: usize) {
        while self.simulations < simulations && self.waiting.len() < most_waiting && !self.is_waiting_for_root() {
            match self.walk.visit() {
                Visit::Decided => self.simulations += 1,
                Visit::Waiting(leaf) => {
                    self.simulations += usize::from(!leaf.is_root());
                    self.waiting.push(leaf);
                }
                Visit::Occupied => break,
            }
        }
    }

    pub fn resolve(&mut self, evaluations: impl IntoIterator<Item = Evaluation>) {
        for (leaf, evaluation) in self.waiting.drain(..).zip(evaluations) {
            self.walk.resolve(&leaf, &evaluation);
        }
    }
}
