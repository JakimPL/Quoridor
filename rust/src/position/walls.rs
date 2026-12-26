use crate::bits::SquareSet;
use crate::board::{Barriers, Board, Grooves, Orientation, WallSlot};

const CONTACTS_TO_CLOSE_AN_AREA: u32 = 2;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct Walls {
    barriers: Barriers,
    anchors: Grooves,
    inner_corners: Grooves,
    reached_corners: SquareSet,
}

impl Walls {
    pub fn none(board: &Board) -> Self {
        Self {
            barriers: board.edges(),
            anchors: Grooves::default(),
            inner_corners: Grooves::default(),
            reached_corners: 0,
        }
    }

    #[inline]
    pub fn barriers(&self) -> &Barriers {
        &self.barriers
    }

    pub fn anchors(&self, orientation: Orientation) -> SquareSet {
        self.anchors.along(orientation)
    }

    pub fn put(&mut self, slot: &WallSlot) {
        self.barriers = self.barriers.with(slot);
        self.anchors.add(slot.orientation, 1 << slot.anchor);
        self.inner_corners.add(slot.orientation, slot.inner_corners);
        self.reached_corners |= slot.reached_corners;
    }

    #[inline]
    pub fn overlap(&self, slot: &WallSlot) -> bool {
        self.barriers.closed().along(slot.orientation) & slot.grooves != 0
    }

    #[inline]
    pub fn cross(&self, slot: &WallSlot) -> bool {
        self.inner_corners.along(slot.orientation.perpendicular()) & slot.inner_corners != 0
    }

    #[inline]
    pub fn could_close_an_area_with(&self, slot: &WallSlot) -> bool {
        let contacts = (self.reached_corners & slot.reached_corners).count_ones() + slot.ends_on_board_edge;
        contacts >= CONTACTS_TO_CLOSE_AN_AREA
    }
}
