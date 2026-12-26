mod seat;

pub use seat::Seat;

use crate::action::Action;
use crate::board::{Orientation, WallSlot};
use crate::rules::{Rules, RulesError};

#[derive(Clone, Debug)]
pub struct Geometry {
    pub rules: Rules,
    pub seats: Vec<Seat>,
    pub slots: Vec<WallSlot>,
}

impl Geometry {
    pub fn new(rules: Rules) -> Result<Self, RulesError> {
        rules.validate()?;
        let board = rules.board();
        Ok(Self { rules, seats: Seat::arrange(&board, rules.players), slots: board.wall_slots(rules.wall_length) })
    }

    pub fn player_count(&self) -> usize {
        self.seats.len()
    }

    pub fn square_count(&self) -> usize {
        self.rules.board().square_count()
    }

    pub fn action_count(&self) -> usize {
        self.square_count() + self.slots.len()
    }

    pub fn action_index(&self, action: Action) -> usize {
        match action {
            Action::Pawn(square) => usize::from(square),
            Action::Wall(slot) => self.square_count() + usize::from(slot),
        }
    }

    pub fn action_at(&self, index: usize) -> Option<Action> {
        if index < self.square_count() {
            return Some(Action::Pawn(index as u8));
        }
        (index < self.action_count()).then(|| Action::Wall((index - self.square_count()) as u16))
    }

    pub fn slot(&self, index: u16) -> &WallSlot {
        &self.slots[usize::from(index)]
    }

    pub fn find_slot(&self, orientation: Orientation, anchor: u8) -> Option<&WallSlot> {
        self.slots.iter().find(|slot| slot.orientation == orientation && slot.anchor == anchor)
    }
}
