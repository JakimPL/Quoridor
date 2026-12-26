use quoridor_engine::position::Position;

use crate::solver::Solver;
use crate::variants::unlimited_variant;

const DEEPEST_SEARCH: u32 = 60;

fn winning_player(width: u8, height: u8, walls_per_player: u8) -> Option<usize> {
    let geometry = unlimited_variant(width, height, walls_per_player, 2, 2);
    let start = Position::initial(&geometry);
    let mut solvers = [Solver::new(&geometry, 0), Solver::new(&geometry, 1)];
    (1..=DEEPEST_SEARCH)
        .find_map(|depth| solvers.iter_mut().position(|solver| solver.forces_win(&start, depth)))
        .map(|player| player + 1)
}

macro_rules! published_winners {
    ($($name:ident: $width:expr, $height:expr, $winners:expr;)*) => {
        $(#[test]
        fn $name() {
            for (walls_per_player, winner) in $winners.into_iter().enumerate() {
                let found = winning_player($width, $height, walls_per_player as u8);
                assert_eq!(found, Some(winner), "{walls_per_player} walls");
            }
        })*
    };
}

published_winners! {
    two_by_three: 2, 3, [2, 1, 1, 1, 1];
    three_by_three: 3, 3, [2, 2, 2, 2, 2];
    four_by_three: 4, 3, [2, 2, 2, 1, 1];
    five_by_three: 5, 3, [2, 2, 2, 1, 1];
    six_by_three: 6, 3, [2, 2, 2, 2, 1];
    three_by_five: 3, 5, [2, 2, 2, 1, 2];
    four_by_five: 4, 5, [2, 2, 2];
    two_by_seven: 2, 7, [2, 2, 1, 1, 1];
    three_by_seven: 3, 7, [2, 2, 2];
    five_by_five: 5, 5, [2, 2, 2];
}
