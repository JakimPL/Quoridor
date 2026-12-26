use std::hint::black_box;
use std::iter::successors;
use std::time::{Duration, Instant};

use quoridor_engine::geometry::Geometry;
use quoridor_engine::position::Position;
use quoridor_engine::rules::Rules;

const DURATION: Duration = Duration::from_secs(2);
const GAMES: usize = 100;
const MOVES_PER_GAME: usize = 200;
const ACTION_STRIDE: usize = 7919;

const STANDARD_RULES: Rules = Rules {
    width: 9,
    height: 9,
    walls_per_player: 10,
    wall_length: 2,
    players: 2,
    repetition_limit: None,
    move_limit: None,
};

fn main() {
    let geometry = Geometry::new(STANDARD_RULES).expect("the standard rules are valid");
    let positions: Vec<Position> = (0..GAMES).flat_map(|game| play_varied_game(&geometry, game)).collect();

    report("legal actions", &positions, |position| position.legal_actions(&geometry).len());
    report("pawn moves", &positions, |position| position.pawn_targets(&geometry).count_ones() as usize);
    report("both distance maps", &positions, |position| {
        geometry.seats.iter().map(|seat| usize::from(position.walls().barriers().distances(seat.goal)[0])).sum()
    });
}

fn play_varied_game(geometry: &Geometry, game: usize) -> Vec<Position> {
    let mut choice = game;
    successors(Some(Position::initial(geometry)), |position| {
        let actions = position.legal_actions(geometry);
        choice += ACTION_STRIDE;
        Some(position.after(geometry, actions[choice % actions.len()]))
    })
    .take_while(|position| position.winner(geometry).is_none())
    .take(MOVES_PER_GAME)
    .collect()
}

fn report(name: &str, positions: &[Position], measure: impl Fn(&Position) -> usize) {
    let start = Instant::now();
    let mut calls = 0;
    while start.elapsed() < DURATION {
        for position in positions {
            black_box(measure(black_box(position)));
        }
        calls += positions.len();
    }
    let nanoseconds = start.elapsed().as_nanos() as f64 / calls as f64;
    println!("{name}: {nanoseconds:.0} ns per position");
}
