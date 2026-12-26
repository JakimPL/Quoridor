use crate::action::Action;
use crate::game::Outcome;
use crate::position::Position;

#[derive(Clone, Debug)]
pub struct Turn {
    pub position: Position,
    pub visits: Vec<(Action, u32)>,
    pub value_for_mover: f32,
    pub moves_played: usize,
}

#[derive(Clone, Debug)]
pub struct FinishedGame {
    pub turns: Vec<Turn>,
    pub outcome: Outcome,
    pub moves_played: usize,
}

impl FinishedGame {
    pub fn result_for_mover_of(&self, turn: &Turn) -> f32 {
        match self.outcome {
            Outcome::Won(winner) if winner == turn.position.side_to_move() => 1.0,
            Outcome::Won(_) => -1.0,
            _ => 0.0,
        }
    }
}
