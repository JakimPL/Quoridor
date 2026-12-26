use super::Position;
use crate::bits::{SquareSet, singleton, union};
use crate::board::Direction;
use crate::geometry::Geometry;

impl Position {
    pub fn pawn_targets(&self, geometry: &Geometry) -> SquareSet {
        let start = singleton(self.pawns[self.side_to_move()]);
        let occupied = union(self.pawns[..geometry.player_count()].iter().copied().map(singleton));
        union(Direction::ALL.map(|direction| self.targets_toward(direction, start, occupied)))
    }

    fn targets_toward(&self, direction: Direction, start: SquareSet, occupied: SquareSet) -> SquareSet {
        let adjacent = self.walls.barriers().advance(start, direction);
        if adjacent & occupied == 0 { adjacent } else { self.jump_targets(direction, adjacent, occupied) }
    }

    fn jump_targets(&self, direction: Direction, jumped_pawn: SquareSet, occupied: SquareSet) -> SquareSet {
        let barriers = self.walls.barriers();
        let behind = barriers.advance(jumped_pawn, direction) & !occupied;
        if behind != 0 {
            return behind;
        }
        union(direction.sides().map(|side| barriers.advance(jumped_pawn, side))) & !occupied
    }
}
