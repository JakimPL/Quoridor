use quoridor_engine::geometry::Geometry;
use quoridor_engine::rules::Rules;

pub fn unlimited_variant(width: u8, height: u8, walls_per_player: u8, wall_length: u8, players: u8) -> Geometry {
    let rules =
        Rules { width, height, walls_per_player, wall_length, players, repetition_limit: None, move_limit: None };
    Geometry::new(rules).expect("the variant must be valid")
}

pub fn limited_variant(width: u8, height: u8, walls_per_player: u8, move_limit: u16) -> Geometry {
    let rules = Rules {
        width,
        height,
        walls_per_player,
        wall_length: 2,
        players: 2,
        repetition_limit: Some(3),
        move_limit: Some(move_limit),
    };
    Geometry::new(rules).expect("the variant must be valid")
}
