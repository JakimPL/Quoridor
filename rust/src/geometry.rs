use crate::action::{Action, Orientation};
use crate::bits::{SquareSet, singleton};
use crate::rules::{Rules, RulesError};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Direction {
    North,
    East,
    South,
    West,
}

impl Direction {
    pub const ALL: [Self; 4] = [Self::North, Self::East, Self::South, Self::West];

    /// Returns the two directions at a right angle to this one.
    pub fn sides(self) -> [Self; 2] {
        match self {
            Self::North | Self::South => [Self::West, Self::East],
            Self::East | Self::West => [Self::North, Self::South],
        }
    }
}

/// A place on the board that can hold one wall.
///
/// Every set is indexed by square. A groove belongs to the square below it (horizontal walls) or
/// to the left of it (vertical walls). A corner belongs to the square at its lower left.
#[derive(Clone, Copy, Debug)]
pub struct WallSlot {
    pub orientation: Orientation,
    /// The lower-left square the wall touches.
    pub anchor: u8,
    /// Grooves the wall fills.
    pub grooves: SquareSet,
    /// Corners strictly inside the wall. Two walls cross when they share one.
    pub inner_corners: SquareSet,
    /// Corners the wall reaches, ends included, that lie inside the board.
    pub corners: SquareSet,
    /// Number of wall ends that lie on the edge of the board.
    pub edge_contacts: u32,
}

/// Everything about a variant that stays fixed during a game.
#[derive(Clone, Debug)]
pub struct Geometry {
    pub rules: Rules,
    pub slots: Vec<WallSlot>,
    pub starts: Vec<u8>,
    pub goals: Vec<SquareSet>,
    /// Grooves along the top edge, which behave as permanent walls.
    pub north_edge: SquareSet,
    /// Grooves along the right edge, which behave as permanent walls.
    pub east_edge: SquareSet,
}

impl Geometry {
    pub fn new(rules: Rules) -> Result<Self, RulesError> {
        rules.validate()?;
        let row = |index: u8| (0..rules.width).fold(0, |set, column| set | singleton(index * rules.width + column));
        let column = |index: u8| (0..rules.height).fold(0, |set, row| set | singleton(row * rules.width + index));

        let bottom = (rules.width / 2, row(rules.height - 1));
        let left = (rules.height / 2 * rules.width, column(rules.width - 1));
        let top = ((rules.height - 1) * rules.width + rules.width / 2, row(0));
        let right = (rules.height / 2 * rules.width + rules.width - 1, column(0));
        let seats = match rules.players {
            2 => vec![bottom, top],
            _ => vec![bottom, left, top, right],
        };

        Ok(Self {
            rules,
            slots: wall_slots(&rules),
            starts: seats.iter().map(|&(start, _)| start).collect(),
            goals: seats.iter().map(|&(_, goal)| goal).collect(),
            north_edge: row(rules.height - 1),
            east_edge: column(rules.width - 1),
        })
    }

    pub fn player_count(&self) -> usize {
        self.goals.len()
    }

    pub fn action_count(&self) -> usize {
        self.rules.square_count() + self.slots.len()
    }

    pub fn action_index(&self, action: Action) -> usize {
        match action {
            Action::Pawn(square) => usize::from(square),
            Action::Wall(slot) => self.rules.square_count() + usize::from(slot),
        }
    }

    pub fn action_at(&self, index: usize) -> Option<Action> {
        let squares = self.rules.square_count();
        if index < squares {
            Some(Action::Pawn(index as u8))
        } else if index < self.action_count() {
            Some(Action::Wall((index - squares) as u16))
        } else {
            None
        }
    }

    pub fn slot_at(&self, orientation: Orientation, anchor: u8) -> Option<u16> {
        self.slots
            .iter()
            .position(|slot| slot.orientation == orientation && slot.anchor == anchor)
            .map(|index| index as u16)
    }
}

fn wall_slots(rules: &Rules) -> Vec<WallSlot> {
    let (width, height, length) = (rules.width, rules.height, rules.wall_length);
    let horizontal =
        (0..height - 1).flat_map(|row| (0..=width - length).map(move |column| (Orientation::Horizontal, column, row)));
    let vertical =
        (0..=height - length).flat_map(|row| (0..width - 1).map(move |column| (Orientation::Vertical, column, row)));
    horizontal.chain(vertical).map(|(orientation, column, row)| wall_slot(rules, orientation, column, row)).collect()
}

fn wall_slot(rules: &Rules, orientation: Orientation, column: u8, row: u8) -> WallSlot {
    let length = rules.wall_length;
    let anchor = row * rules.width + column;
    let (stride, offset, side) = match orientation {
        Orientation::Horizontal => (1, column, rules.width),
        Orientation::Vertical => (rules.width, row, rules.height),
    };
    let squares = |count: u8| (0..count).fold(0, |set, step| set | singleton(anchor + step * stride));

    let starts_at_edge = offset == 0;
    let ends_at_edge = offset + length == side;
    let inner_corners = squares(length - 1);
    let mut corners = inner_corners;
    if !starts_at_edge {
        corners |= singleton(anchor - stride);
    }
    if !ends_at_edge {
        corners |= singleton(anchor + (length - 1) * stride);
    }

    WallSlot {
        orientation,
        anchor,
        grooves: squares(length),
        inner_corners,
        corners,
        edge_contacts: u32::from(starts_at_edge) + u32::from(ends_at_edge),
    }
}
