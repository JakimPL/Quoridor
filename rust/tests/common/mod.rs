use quoridor_engine::geometry::Geometry;
use quoridor_engine::rules::Rules;

pub fn unlimited_variant(width: u8, height: u8, walls_per_player: u8, wall_length: u8, players: u8) -> Geometry {
    Geometry::new(Rules {
        width,
        height,
        walls_per_player,
        wall_length,
        players,
        repetition_limit: None,
        move_limit: None,
    })
    .expect("the variant must be valid")
}
