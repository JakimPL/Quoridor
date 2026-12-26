use quoridor_engine::action::Action;
use quoridor_engine::geometry::Geometry;
use quoridor_engine::position::{Position, WallVerdict};

use crate::plain_board::PlainBoard;
use crate::random_play::RandomPlayer;
use crate::variants::unlimited_variant;

const GAMES_PER_VARIANT: u64 = 20;
const MOVES_PER_GAME: usize = 120;

fn check_random_games(geometry: &Geometry) {
    let refused_walls: usize = (0..GAMES_PER_VARIANT).map(|seed| check_random_game(geometry, seed)).sum();
    assert!(refused_walls > 0, "the games must reach positions where a wall closes the last route");
}

fn check_random_game(geometry: &Geometry, seed: u64) -> usize {
    let mut player = RandomPlayer::new(seed);
    let mut position = Position::initial(geometry);
    let mut refused_walls = 0;
    for _ in 0..MOVES_PER_GAME {
        if position.winner(geometry).is_some() {
            break;
        }
        let actions = position.legal_actions(geometry);
        check_nobody_is_jailed(geometry, &position);
        refused_walls += check_every_wall(geometry, &position, &actions);
        position = position.after(geometry, player.choose_mostly_walls(&actions));
    }
    refused_walls
}

fn check_nobody_is_jailed(geometry: &Geometry, position: &Position) {
    let board = PlainBoard::new(geometry, position);
    assert_eq!(board.first_player_cut_off(geometry, position), None, "{position:?}");
    if geometry.player_count() == 2 {
        assert_ne!(position.pawn_targets(geometry), 0, "{position:?}");
    }
}

fn check_every_wall(geometry: &Geometry, position: &Position, actions: &[Action]) -> usize {
    let board = PlainBoard::new(geometry, position);
    let mut refused_walls = 0;
    for slot in 0..geometry.slots.len() as u16 {
        let verdict = position.wall_verdict(geometry, slot);
        assert_eq!(verdict == WallVerdict::Legal, actions.contains(&Action::Wall(slot)), "{slot} in {position:?}");
        if matches!(verdict, WallVerdict::Legal | WallVerdict::ClosesRoute(_)) {
            let expected = plain_verdict(geometry, position, &board, slot);
            assert_eq!(verdict, expected, "{slot} in {position:?}");
            refused_walls += usize::from(expected != WallVerdict::Legal);
        }
    }
    refused_walls
}

fn plain_verdict(geometry: &Geometry, position: &Position, board: &PlainBoard, slot: u16) -> WallVerdict {
    let slot = geometry.slot(slot);
    board
        .with_wall(slot.orientation, slot.anchor)
        .first_player_cut_off(geometry, position)
        .map_or(WallVerdict::Legal, WallVerdict::ClosesRoute)
}

macro_rules! route_rule_tests {
    ($($name:ident: $width:expr, $height:expr, $walls:expr, $length:expr, $players:expr;)*) => {
        $(#[test]
        fn $name() {
            check_random_games(&unlimited_variant($width, $height, $walls, $length, $players));
        })*
    };
}

route_rule_tests! {
    standard_board: 9, 9, 10, 2, 2;
    small_board: 5, 5, 6, 2, 2;
    narrow_board: 3, 9, 8, 2, 2;
    even_board: 6, 4, 8, 2, 2;
    single_square_walls: 5, 6, 14, 1, 2;
    long_walls: 7, 8, 8, 3, 2;
    largest_board: 16, 8, 20, 2, 2;
    four_players: 9, 9, 8, 2, 4;
    four_players_on_a_small_board: 5, 5, 4, 2, 4;
}
