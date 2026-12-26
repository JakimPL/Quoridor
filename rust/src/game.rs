use std::sync::Arc;

use crate::action::Action;
use crate::geometry::Geometry;
use crate::position::Position;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Outcome {
    Ongoing,
    Won(usize),
    DrawnByRepetition,
    DrawnByMoveLimit,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PlayError {
    GameOver,
    IllegalAction,
}

#[derive(Clone, Debug)]
pub struct Game {
    geometry: Arc<Geometry>,
    positions: Vec<Position>,
}

impl Game {
    pub fn new(geometry: Arc<Geometry>) -> Self {
        let position = Position::initial(&geometry);
        Self::from_position(geometry, position)
    }

    pub fn from_position(geometry: Arc<Geometry>, position: Position) -> Self {
        Self { geometry, positions: vec![position] }
    }

    pub fn geometry(&self) -> &Geometry {
        &self.geometry
    }

    pub fn position(&self) -> &Position {
        &self.positions[self.positions.len() - 1]
    }

    pub fn moves_played(&self) -> usize {
        self.positions.len() - 1
    }

    pub fn outcome(&self) -> Outcome {
        let rules = &self.geometry.rules;
        if let Some(player) = self.position().winner(&self.geometry) {
            return Outcome::Won(player);
        }
        if rules.repetition_limit.is_some_and(|limit| self.occurrences() >= usize::from(limit)) {
            return Outcome::DrawnByRepetition;
        }
        if rules.move_limit.is_some_and(|limit| self.moves_played() >= usize::from(limit)) {
            return Outcome::DrawnByMoveLimit;
        }
        Outcome::Ongoing
    }

    pub fn occurrences(&self) -> usize {
        let current = self.position();
        self.positions
            .iter()
            .rev()
            .take_while(|position| position.walls() == current.walls())
            .filter(|position| *position == current)
            .count()
    }

    pub fn legal_actions(&self) -> Vec<Action> {
        match self.outcome() {
            Outcome::Ongoing => self.position().legal_actions(&self.geometry),
            _ => Vec::new(),
        }
    }

    pub fn play(&mut self, action: Action) -> Result<(), PlayError> {
        if self.outcome() != Outcome::Ongoing {
            return Err(PlayError::GameOver);
        }
        if !self.position().is_legal(&self.geometry, action) {
            return Err(PlayError::IllegalAction);
        }
        self.advance(action);
        Ok(())
    }

    pub(crate) fn advance(&mut self, legal_action: Action) {
        let next = self.position().after(&self.geometry, legal_action);
        self.positions.push(next);
    }

    pub(crate) fn rewind(&mut self, moves: usize) {
        self.positions.truncate(self.positions.len() - moves);
    }

    pub fn undo(&mut self) -> bool {
        let has_moves = self.moves_played() > 0;
        if has_moves {
            self.positions.pop();
        }
        has_moves
    }
}
