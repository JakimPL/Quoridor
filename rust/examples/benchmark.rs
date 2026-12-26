//! Measures how fast one processor core plays random games on the standard board.

use std::hint::black_box;
use std::time::{Duration, Instant};

use quoridor_engine::action::Action;
use quoridor_engine::geometry::Geometry;
use quoridor_engine::position::Position;
use quoridor_engine::rules::Rules;

const DURATION: Duration = Duration::from_secs(3);
const MOVE_LIMIT: usize = 200;

fn main() {
    let geometry = Geometry::new(Rules {
        width: 9,
        height: 9,
        walls_per_player: 10,
        wall_length: 2,
        players: 2,
        repetition_limit: None,
        move_limit: None,
    })
    .expect("the standard rules are valid");

    let positions = sample_positions(&geometry);
    report("legal actions", &positions, |position| position.legal_actions(&geometry).len());
    report("pawn moves", &positions, |position| position.pawn_targets(&geometry).count_ones() as usize);
    report("both distance maps", &positions, |position| {
        geometry.goals.iter().map(|&goal| usize::from(position.barriers().distances(goal)[0])).sum()
    });
}

fn sample_positions(geometry: &Geometry) -> Vec<Position> {
    let mut state: u64 = 1;
    let mut positions = Vec::new();
    for _ in 0..100 {
        let mut position = Position::initial(geometry);
        for _ in 0..MOVE_LIMIT {
            if position.winner(geometry).is_some() {
                break;
            }
            positions.push(position);
            let actions: Vec<Action> = position.legal_actions(geometry);
            state = state.wrapping_mul(6_364_136_223_846_793_005).wrapping_add(1_442_695_040_888_963_407);
            position = position.after(geometry, actions[(state >> 33) as usize % actions.len()]);
        }
    }
    positions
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
