#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Action {
    Pawn(u8),
    Wall(u16),
}
