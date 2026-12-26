use std::sync::Arc;

use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;

use super::variant::Variant;
use crate::action::{Action, Orientation};
use crate::bits::members;
use crate::game::{Game as EngineGame, Outcome, PlayError};
use crate::geometry::Geometry;
use crate::position::{Position, Setup, WallVerdict};
use crate::routes::UNREACHABLE;

#[pyclass(frozen, eq, hash, from_py_object, module = "quoridor._engine")]
#[derive(Clone, Copy, PartialEq, Eq, Hash)]
pub enum OutcomeKind {
    Ongoing,
    Won,
    DrawnByRepetition,
    DrawnByMoveLimit,
}

#[pyclass(frozen, eq, hash, from_py_object, module = "quoridor._engine")]
#[derive(Clone, Copy, PartialEq, Eq, Hash)]
pub enum WallRule {
    Legal,
    NoWallsLeft,
    Overlaps,
    Crosses,
    ClosesRoute,
}

#[pyclass(module = "quoridor._engine")]
pub struct Game {
    game: EngineGame,
}

impl Game {
    fn geometry(&self) -> &Geometry {
        self.game.geometry()
    }

    fn position(&self) -> &Position {
        self.game.position()
    }

    fn players(&self) -> std::ops::Range<usize> {
        0..self.geometry().player_count()
    }

    fn check_player(&self, player: usize) -> PyResult<()> {
        if self.players().contains(&player) {
            Ok(())
        } else {
            Err(PyValueError::new_err("the player must be one of the players in the game"))
        }
    }

    fn action(&self, index: usize) -> PyResult<Action> {
        self.geometry()
            .action_at(index)
            .ok_or_else(|| PyValueError::new_err("the action number must belong to this variant"))
    }
}

#[pymethods]
impl Game {
    #[new]
    fn new(variant: &Variant) -> Self {
        Self { game: EngineGame::new(Arc::clone(&variant.geometry)) }
    }

    #[staticmethod]
    #[pyo3(signature = (variant, *, horizontal_walls, vertical_walls, pawns, walls_left, side_to_move))]
    fn from_setup(
        variant: &Variant,
        horizontal_walls: Vec<u8>,
        vertical_walls: Vec<u8>,
        pawns: Vec<u8>,
        walls_left: Vec<u8>,
        side_to_move: u8,
    ) -> PyResult<Self> {
        let setup = Setup { horizontal_walls, vertical_walls, pawns, walls_left, side_to_move };
        let position = Position::from_setup(&variant.geometry, &setup)
            .map_err(|error| PyValueError::new_err(error.to_string()))?;
        Ok(Self { game: EngineGame::from_position(Arc::clone(&variant.geometry), position) })
    }

    #[getter]
    fn side_to_move(&self) -> usize {
        self.position().side_to_move()
    }

    #[getter]
    fn moves_played(&self) -> usize {
        self.game.moves_played()
    }

    #[getter]
    fn occurrences(&self) -> usize {
        self.game.occurrences()
    }

    #[getter]
    fn pawns(&self) -> Vec<usize> {
        self.players().map(|player| usize::from(self.position().pawn(player))).collect()
    }

    #[getter]
    fn walls_left(&self) -> Vec<usize> {
        self.players().map(|player| usize::from(self.position().walls_left(player))).collect()
    }

    #[getter]
    fn horizontal_walls(&self) -> Vec<usize> {
        members(self.position().walls(Orientation::Horizontal)).map(usize::from).collect()
    }

    #[getter]
    fn vertical_walls(&self) -> Vec<usize> {
        members(self.position().walls(Orientation::Vertical)).map(usize::from).collect()
    }

    /// Returns the kind of result and the winner, if any.
    fn outcome(&self) -> (OutcomeKind, Option<usize>) {
        match self.game.outcome() {
            Outcome::Ongoing => (OutcomeKind::Ongoing, None),
            Outcome::Won(player) => (OutcomeKind::Won, Some(player)),
            Outcome::DrawnByRepetition => (OutcomeKind::DrawnByRepetition, None),
            Outcome::DrawnByMoveLimit => (OutcomeKind::DrawnByMoveLimit, None),
        }
    }

    fn legal_actions(&self) -> Vec<usize> {
        let geometry = self.geometry();
        self.game.legal_actions().into_iter().map(|action| geometry.action_index(action)).collect()
    }

    /// Returns the rule that decides a wall placement and the player it would cut off, if any.
    fn wall_verdict(&self, action: usize) -> PyResult<(WallRule, Option<usize>)> {
        let Action::Wall(slot) = self.action(action)? else {
            return Err(PyValueError::new_err("the action must be a wall placement"));
        };
        Ok(match self.position().wall_verdict(self.geometry(), slot) {
            WallVerdict::Legal => (WallRule::Legal, None),
            WallVerdict::NoWallsLeft => (WallRule::NoWallsLeft, None),
            WallVerdict::Overlaps => (WallRule::Overlaps, None),
            WallVerdict::Crosses => (WallRule::Crosses, None),
            WallVerdict::ClosesRoute(player) => (WallRule::ClosesRoute, Some(player)),
        })
    }

    fn play(&mut self, action: usize) -> PyResult<()> {
        let action = self.action(action)?;
        self.game.play(action).map_err(|error| {
            PyValueError::new_err(match error {
                PlayError::GameOver => "the game is over",
                PlayError::IllegalAction => "the action must be legal in the current position",
            })
        })
    }

    /// Takes back the last move and tells whether there was one.
    fn undo(&mut self) -> bool {
        self.game.undo()
    }

    fn copy(&self) -> Self {
        Self { game: self.game.clone() }
    }

    /// Returns the steps from every square to the player's goal line, with walls but not pawns.
    fn distances(&self, player: usize) -> PyResult<Vec<Option<u8>>> {
        self.check_player(player)?;
        let distances = self.position().barriers().distances(self.geometry().goals[player]);
        Ok(distances[..self.geometry().rules.square_count()]
            .iter()
            .map(|&distance| (distance != UNREACHABLE).then_some(distance))
            .collect())
    }
}
