/// A set of squares, or of the grooves and corners attached to them, one bit per square.
pub type SquareSet = u128;

/// Returns the set that contains a single square.
#[inline]
pub fn singleton(square: u8) -> SquareSet {
    1 << square
}

/// Iterates over the members of a set in increasing order.
pub fn members(mut set: SquareSet) -> impl Iterator<Item = u8> {
    std::iter::from_fn(move || {
        if set == 0 {
            return None;
        }
        let square = set.trailing_zeros() as u8;
        set &= set - 1;
        Some(square)
    })
}
