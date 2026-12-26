use std::collections::HashSet;

use quoridor_engine::bits::members;
use quoridor_engine::board::Orientation;
use quoridor_engine::geometry::Geometry;
use quoridor_engine::position::Position;

type Square = (i32, i32);
type Side = (Square, Square);

#[derive(Clone)]
pub struct PlainBoard {
    width: i32,
    height: i32,
    wall_length: i32,
    closed_sides: HashSet<Side>,
}

impl PlainBoard {
    pub fn new(geometry: &Geometry, position: &Position) -> Self {
        let mut board = Self {
            width: i32::from(geometry.rules.width),
            height: i32::from(geometry.rules.height),
            wall_length: i32::from(geometry.rules.wall_length),
            closed_sides: HashSet::new(),
        };
        for orientation in [Orientation::Horizontal, Orientation::Vertical] {
            for anchor in members(position.walls().anchors(orientation)) {
                board.put_wall(orientation, anchor);
            }
        }
        board
    }

    pub fn with_wall(&self, orientation: Orientation, anchor: u8) -> Self {
        let mut board = self.clone();
        board.put_wall(orientation, anchor);
        board
    }

    pub fn first_player_cut_off(&self, geometry: &Geometry, position: &Position) -> Option<usize> {
        (0..geometry.player_count()).find(|&player| !self.has_route(geometry, position, player))
    }

    fn has_route(&self, geometry: &Geometry, position: &Position, player: usize) -> bool {
        let area = self.area_around(self.square(position.pawn(player)));
        members(geometry.seats[player].goal).any(|goal| area.contains(&self.square(goal)))
    }

    fn put_wall(&mut self, orientation: Orientation, anchor: u8) {
        let (column, row) = self.square(anchor);
        self.closed_sides.extend((0..self.wall_length).map(|step| match orientation {
            Orientation::Horizontal => ((column + step, row), (column + step, row + 1)),
            Orientation::Vertical => ((column, row + step), (column + 1, row + step)),
        }));
    }

    fn area_around(&self, start: Square) -> HashSet<Square> {
        let mut area = HashSet::from([start]);
        let mut pending = vec![start];
        while let Some(square) = pending.pop() {
            for neighbor in self.connected_squares(square) {
                if area.insert(neighbor) {
                    pending.push(neighbor);
                }
            }
        }
        area
    }

    fn connected_squares(&self, square: Square) -> Vec<Square> {
        let (column, row) = square;
        [(column + 1, row), (column - 1, row), (column, row + 1), (column, row - 1)]
            .into_iter()
            .filter(|&neighbor| self.is_inside(neighbor) && !self.is_closed(square, neighbor))
            .collect()
    }

    fn is_inside(&self, (column, row): Square) -> bool {
        (0..self.width).contains(&column) && (0..self.height).contains(&row)
    }

    fn is_closed(&self, first: Square, second: Square) -> bool {
        self.closed_sides.contains(&(first.min(second), first.max(second)))
    }

    fn square(&self, index: u8) -> Square {
        (i32::from(index) % self.width, i32::from(index) / self.width)
    }
}
