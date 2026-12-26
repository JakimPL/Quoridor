use super::Frame;
use crate::bits::{SquareSet, members};
use crate::board::{Board, Orientation, UNREACHABLE};
use crate::geometry::Geometry;
use crate::position::Position;

pub const PLANE_COUNT: usize = 8;
const SINGLE_GROOVE: u8 = 1;
const CLOSED_OFF: f32 = 2.0;

struct PlaneWriter<'a> {
    board: Board,
    frame: Frame,
    planes: std::slice::ChunksExactMut<'a, f32>,
}

pub fn write_planes(geometry: &Geometry, position: &Position, frame: Frame, output: &mut [f32]) {
    output.fill(0.0);
    let board = geometry.rules.board();
    let mut writer = PlaneWriter { board, frame, planes: output.chunks_exact_mut(geometry.square_count()) };
    let players = [position.side_to_move(), 1 - position.side_to_move()];
    for player in players {
        writer.write_pawn(position.pawn(player));
    }
    for orientation in [Orientation::Horizontal, Orientation::Vertical] {
        writer.write_grooves(orientation, inner_grooves(&board, position, orientation));
    }
    for player in players {
        writer.write_share(position.walls_left(player), geometry.rules.walls_per_player);
    }
    for player in players {
        let distances = position.walls().barriers().distances(geometry.seats[player].goal);
        writer.write_distances(&distances[..geometry.square_count()]);
    }
}

fn inner_grooves(board: &Board, position: &Position, orientation: Orientation) -> SquareSet {
    position.walls().barriers().closed().along(orientation) & !board.edges().closed().along(orientation)
}

impl PlaneWriter<'_> {
    fn write_pawn(&mut self, square: u8) {
        let seen = usize::from(self.frame.square(&self.board, square));
        self.next_plane()[seen] = 1.0;
    }

    fn write_grooves(&mut self, orientation: Orientation, grooves: SquareSet) {
        let (board, frame) = (self.board, self.frame);
        let plane = self.next_plane();
        for groove in members(grooves) {
            plane[usize::from(frame.wall_anchor(&board, orientation, groove, SINGLE_GROOVE))] = 1.0;
        }
    }

    fn write_share(&mut self, amount: u8, whole: u8) {
        let share = if whole == 0 { 0.0 } else { f32::from(amount) / f32::from(whole) };
        self.next_plane().fill(share);
    }

    fn write_distances(&mut self, distances: &[u8]) {
        let (board, frame) = (self.board, self.frame);
        let longest_side = f32::from(board.width) + f32::from(board.height);
        let plane = self.next_plane();
        for (square, &distance) in distances.iter().enumerate() {
            let seen = usize::from(frame.square(&board, square as u8));
            plane[seen] = if distance == UNREACHABLE { CLOSED_OFF } else { f32::from(distance) / longest_side };
        }
    }

    fn next_plane(&mut self) -> &mut [f32] {
        self.planes.next().expect("the output has room for every plane")
    }
}
