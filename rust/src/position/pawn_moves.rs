use super::Position;
use crate::bits::{SquareSet, singleton};
use crate::geometry::{Direction, Geometry};
use crate::routes::Barriers;

impl Barriers {
    /// Returns the connected square in a direction, or `None` at a wall or an edge.
    fn step(&self, square: u8, direction: Direction) -> Option<u8> {
        let is_open = |grooves: SquareSet, owner: u8| grooves & singleton(owner) == 0;
        match direction {
            Direction::North => is_open(self.north, square).then(|| square + self.width),
            Direction::East => is_open(self.east, square).then(|| square + 1),
            Direction::South => {
                (square >= self.width && is_open(self.north, square - self.width)).then(|| square - self.width)
            }
            Direction::West => (square > 0 && is_open(self.east, square - 1)).then(|| square - 1),
        }
    }
}

impl Position {
    /// Returns the squares the player to move can reach with a step, a jump, or a side jump.
    pub fn pawn_targets(&self, geometry: &Geometry) -> SquareSet {
        let start = self.pawns[self.side_to_move()];
        let occupied = self.occupied_squares(geometry);
        let is_empty = |square: &u8| occupied & singleton(*square) == 0;

        let mut targets = 0;
        for direction in Direction::ALL {
            let Some(adjacent) = self.barriers.step(start, direction) else {
                continue;
            };
            if is_empty(&adjacent) {
                targets |= singleton(adjacent);
                continue;
            }
            if let Some(behind) = self.barriers.step(adjacent, direction).filter(is_empty) {
                targets |= singleton(behind);
                continue;
            }
            for side in direction.sides() {
                if let Some(beside) = self.barriers.step(adjacent, side).filter(is_empty) {
                    targets |= singleton(beside);
                }
            }
        }
        targets
    }

    fn occupied_squares(&self, geometry: &Geometry) -> SquareSet {
        self.pawns[..geometry.player_count()].iter().fold(0, |set, &square| set | singleton(square))
    }
}
