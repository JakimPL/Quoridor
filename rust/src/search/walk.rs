use std::fmt;

use super::tree::{EdgeId, Tree};
use super::{Evaluation, SearchSettings};
use crate::game::{Game, Outcome};
use crate::position::Position;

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

#[derive(Clone, Debug)]
pub struct Leaf {
    path: Vec<EdgeId>,
    pub position: Position,
}

impl Leaf {
    pub fn is_root(&self) -> bool {
        self.path.is_empty()
    }
}

#[derive(Clone, Debug)]
pub enum Visit {
    Decided,
    Waiting(Leaf),
    Occupied,
}

#[derive(Clone, Debug)]
pub struct TreeWalk {
    game: Game,
    settings: SearchSettings,
    tree: Tree,
}

impl TreeWalk {
    pub fn new(game: Game, settings: SearchSettings) -> Result<Self, SearchError> {
        if !(0.0..=1.0).contains(&settings.breadth) {
            return Err(SearchError::Breadth);
        }
        if game.geometry().player_count() != SUPPORTED_PLAYERS {
            return Err(SearchError::PlayerCount);
        }
        if game.outcome() != Outcome::Ongoing {
            return Err(SearchError::GameOver);
        }
        Ok(Self { game, settings, tree: Tree::default() })
    }

    pub fn game(&self) -> &Game {
        &self.game
    }

    pub fn tree(&self) -> &Tree {
        &self.tree
    }

    pub fn into_game(self) -> Game {
        self.game
    }

    pub fn visit(&mut self) -> Visit {
        let path = self.descend();
        let outcome = self.game.outcome();
        let position = *self.game.position();
        self.game.rewind(path.len());
        match outcome {
            Outcome::Ongoing => self.wait_at_end_of(path, position),
            Outcome::Won(_) => self.decide(&path, LOSS),
            Outcome::DrawnByRepetition | Outcome::DrawnByMoveLimit => self.decide(&path, DRAW),
        }
    }

    pub fn resolve(&mut self, leaf: &Leaf, evaluation: &Evaluation) {
        self.tree.stop_waiting(&leaf.path);
        if leaf.is_root() {
            self.tree.add_node(None, &evaluation.clone().widened(self.settings.breadth));
        } else {
            self.tree.add_node(leaf.path.last().copied(), evaluation);
            self.tree.record(&leaf.path, evaluation.value_for_mover);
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

    fn wait_at_end_of(&mut self, path: Vec<EdgeId>, position: Position) -> Visit {
        if self.tree.is_waiting_at_end_of(&path) {
            return Visit::Occupied;
        }
        self.tree.start_waiting(&path);
        Visit::Waiting(Leaf { path, position })
    }

    fn decide(&mut self, path: &[EdgeId], value_for_player_at_end: f32) -> Visit {
        self.tree.record(path, value_for_player_at_end);
        Visit::Decided
    }
}
