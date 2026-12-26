#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Orientation {
    Horizontal,
    Vertical,
}

/// One turn. Actions are numbered with pawn targets first, then wall slots.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Action {
    /// The square the pawn lands on. The pawn's own square stands for a passed turn.
    Pawn(u8),
    /// The index of a slot in `Geometry::slots`.
    Wall(u16),
}
