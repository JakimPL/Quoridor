pub type SquareSet = u128;

#[inline]
pub fn singleton(square: u8) -> SquareSet {
    1 << square
}

#[inline]
pub fn lowest_member(set: SquareSet) -> SquareSet {
    set & set.wrapping_neg()
}

#[inline]
pub fn contains(set: SquareSet, square: u8) -> bool {
    set & singleton(square) != 0
}

pub fn union(sets: impl IntoIterator<Item = SquareSet>) -> SquareSet {
    sets.into_iter().fold(0, |joined, set| joined | set)
}

pub fn members(mut set: SquareSet) -> impl Iterator<Item = u8> {
    std::iter::from_fn(move || {
        let square = (set != 0).then(|| set.trailing_zeros() as u8)?;
        set &= set - 1;
        Some(square)
    })
}
