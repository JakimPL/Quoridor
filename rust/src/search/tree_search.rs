use std::fmt;

use super::tree::{EdgeId, Tree};
use super::{Evaluator, Line, SearchSettings};
use crate::game::{Game, Outcome};
use crate::geometry::Geometry;

const SUPPORTED_PLAYERS: usize = 2;
const LOSS: f32 = -1.0;
const DRAW: f32 = 0.0;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SearchError {
    GameOver,
    PlayerCount,
    Breadth,
}

impl fmt::Display for SearchError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(match self {
            Self::GameOver => "the game must still be in progress",
            Self::PlayerCount => "the search works for games with two players",
            Self::Breadth => "the breadth must be between 0 and 1",
        })
    }
}

impl std::error::Error for SearchError {}

pub struct Search<E> {
    game: Game,
    evaluator: E,
    settings: SearchSettings,
    tree: Tree,
    simulations: usize,
}

impl<E: Evaluator> Search<E> {
    pub fn new(game: Game, evaluator: E, settings: SearchSettings) -> Result<Self, SearchError> {
        if !(0.0..=1.0).contains(&settings.breadth) {
            return Err(SearchError::Breadth);
        }
        if game.geometry().player_count() != SUPPORTED_PLAYERS {
            return Err(SearchError::PlayerCount);
        }
        if game.outcome() != Outcome::Ongoing {
            return Err(SearchError::GameOver);
        }
        let mut tree = Tree::default();
        tree.add_node(None, &evaluator.evaluate(game.geometry(), game.position()).widened(settings.breadth));
        Ok(Self { game, evaluator, settings, tree, simulations: 0 })
    }

    pub fn geometry(&self) -> &Geometry {
        self.game.geometry()
    }

    pub fn simulations(&self) -> usize {
        self.simulations
    }

    pub fn best_lines(&self, count: usize, longest: usize) -> Vec<Line> {
        self.tree.best_lines(count, longest)
    }

    pub fn run(&mut self, simulations: usize) {
        for _ in 0..simulations {
            self.simulate();
        }
        self.simulations += simulations;
    }

    fn simulate(&mut self) {
        let path = self.descend();
        let value = self.value_at_end_of(&path);
        self.tree.record(&path, value);
        for _ in &path {
            self.game.undo();
        }
    }

    fn descend(&mut self) -> Vec<EdgeId> {
        let mut path = Vec::new();
        let mut node = self.tree.root();
        while let Some(edge) = node.and_then(|node| self.tree.most_promising_edge(node, &self.settings)) {
            self.game.advance(self.tree.edge(edge).action);
            path.push(edge);
            node = self.tree.child(edge);
        }
        path
    }

    fn value_at_end_of(&mut self, path: &[EdgeId]) -> f32 {
        match self.game.outcome() {
            Outcome::Ongoing => self.expand_after(path),
            Outcome::Won(_) => LOSS,
            Outcome::DrawnByRepetition | Outcome::DrawnByMoveLimit => DRAW,
        }
    }

    fn expand_after(&mut self, path: &[EdgeId]) -> f32 {
        let evaluation = self.evaluator.evaluate(self.game.geometry(), self.game.position());
        self.tree.add_node(path.last().copied(), &evaluation);
        evaluation.value_for_mover
    }
}
