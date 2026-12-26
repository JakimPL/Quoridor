use crate::bits::members;
use crate::board::Orientation;
use crate::geometry::Geometry;
use crate::position::{Position, Setup, SetupError};

const PLAYERS: usize = 2;
const SET_LENGTH: usize = 16;
const WALLS_START: usize = 2 * PLAYERS + 1;
pub const PACKED_LENGTH: usize = WALLS_START + 2 * SET_LENGTH;

pub type PackedPosition = [u8; PACKED_LENGTH];

pub fn pack(position: &Position) -> PackedPosition {
    let mut packed = [0; PACKED_LENGTH];
    for player in 0..PLAYERS {
        packed[player] = position.pawn(player);
        packed[PLAYERS + player] = position.walls_left(player);
    }
    packed[2 * PLAYERS] = position.side_to_move() as u8;
    let (horizontal, vertical) = packed[WALLS_START..].split_at_mut(SET_LENGTH);
    horizontal.copy_from_slice(&position.walls().anchors(Orientation::Horizontal).to_le_bytes());
    vertical.copy_from_slice(&position.walls().anchors(Orientation::Vertical).to_le_bytes());
    packed
}

pub fn unpack(geometry: &Geometry, packed: &PackedPosition) -> Result<Position, SetupError> {
    let (horizontal, vertical) = packed[WALLS_START..].split_at(SET_LENGTH);
    let setup = Setup {
        horizontal_walls: anchors_from(horizontal),
        vertical_walls: anchors_from(vertical),
        pawns: packed[..PLAYERS].to_vec(),
        walls_left: packed[PLAYERS..2 * PLAYERS].to_vec(),
        side_to_move: packed[2 * PLAYERS],
    };
    Position::from_setup(geometry, &setup)
}

fn anchors_from(bytes: &[u8]) -> Vec<u8> {
    let mut set = [0; SET_LENGTH];
    set.copy_from_slice(bytes);
    members(u128::from_le_bytes(set)).collect()
}
