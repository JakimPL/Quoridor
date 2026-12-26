use quoridor_engine::action::Action;
use quoridor_engine::bits::members;
use quoridor_engine::board::Orientation;
use quoridor_engine::geometry::Geometry;
use quoridor_engine::neural::{Frame, Frames, PLANE_COUNT, evaluation_from_logits, pack, unpack, write_planes};
use quoridor_engine::position::{Position, Setup};

use crate::random_play::RandomPlayer;
use crate::variants::unlimited_variant;

const GAMES: u64 = 8;
const MOVES_PER_GAME: usize = 60;
const MIRRORED: Frame = Frame { flips_rows: false, flips_columns: true };
const TURNED: Frame = Frame { flips_rows: true, flips_columns: false };

fn variants() -> [Geometry; 5] {
    [
        unlimited_variant(9, 9, 10, 2, 2),
        unlimited_variant(5, 5, 5, 2, 2),
        unlimited_variant(6, 4, 6, 2, 2),
        unlimited_variant(7, 8, 6, 3, 2),
        unlimited_variant(5, 6, 9, 1, 2),
    ]
}

fn for_each_random_position(geometry: &Geometry, mut check: impl FnMut(&Position)) {
    for seed in 0..GAMES {
        let mut player = RandomPlayer::new(seed);
        let mut position = Position::initial(geometry);
        for _ in 0..MOVES_PER_GAME {
            if position.winner(geometry).is_some() {
                break;
            }
            check(&position);
            position = position.after(geometry, player.choose_mostly_walls(&position.legal_actions(geometry)));
        }
    }
}

fn transformed(geometry: &Geometry, position: &Position, frame: Frame) -> Position {
    let board = geometry.rules.board();
    let walls = |orientation| {
        members(position.walls().anchors(orientation))
            .map(|anchor| frame.wall_anchor(&board, orientation, anchor, geometry.rules.wall_length))
            .collect()
    };
    let swaps_players = frame.flips_rows;
    let mut pawns: Vec<u8> = (0..2).map(|player| frame.square(&board, position.pawn(player))).collect();
    let mut walls_left: Vec<u8> = (0..2).map(|player| position.walls_left(player)).collect();
    let mut side_to_move = position.side_to_move() as u8;
    if swaps_players {
        pawns.reverse();
        walls_left.reverse();
        side_to_move = 1 - side_to_move;
    }
    let setup = Setup {
        horizontal_walls: walls(Orientation::Horizontal),
        vertical_walls: walls(Orientation::Vertical),
        pawns,
        walls_left,
        side_to_move,
    };
    Position::from_setup(geometry, &setup).expect("a transformed position follows the rules")
}

fn planes(geometry: &Geometry, position: &Position, is_mirrored: bool) -> Vec<f32> {
    let mut output = vec![f32::NAN; PLANE_COUNT * geometry.square_count()];
    write_planes(geometry, position, Frame::of_mover(position, is_mirrored), &mut output);
    output
}

fn seen_legal_actions(geometry: &Geometry, frames: &Frames, position: &Position, frame: Frame) -> Vec<usize> {
    let indices = frames.action_indices(frame);
    let mut seen: Vec<usize> =
        position.legal_actions(geometry).into_iter().map(|action| indices[geometry.action_index(action)]).collect();
    seen.sort_unstable();
    seen
}

#[test]
fn both_players_see_the_same_situation_the_same_way() {
    for geometry in variants() {
        let frames = Frames::new(&geometry);
        for_each_random_position(&geometry, |position| {
            let turned = transformed(&geometry, position, TURNED);
            assert_eq!(planes(&geometry, position, false), planes(&geometry, &turned, false));
            assert_eq!(
                seen_legal_actions(&geometry, &frames, position, Frame::of_mover(position, false)),
                seen_legal_actions(&geometry, &frames, &turned, Frame::of_mover(&turned, false)),
            );
        });
    }
}

#[test]
fn mirrored_planes_show_the_mirrored_position() {
    for geometry in variants() {
        let frames = Frames::new(&geometry);
        for_each_random_position(&geometry, |position| {
            let mirrored = transformed(&geometry, position, MIRRORED);
            assert_eq!(planes(&geometry, position, true), planes(&geometry, &mirrored, false));
            assert_eq!(
                seen_legal_actions(&geometry, &frames, position, Frame::of_mover(position, true)),
                seen_legal_actions(&geometry, &frames, &mirrored, Frame::of_mover(&mirrored, false)),
            );
        });
    }
}

#[test]
fn every_frame_is_undone_by_applying_it_twice() {
    for geometry in variants() {
        let frames = Frames::new(&geometry);
        for frame in Frame::ALL {
            let indices = frames.action_indices(frame);
            assert!((0..geometry.action_count()).all(|index| indices[indices[index]] == index));
        }
    }
}

#[test]
fn the_network_prefers_the_action_with_the_highest_answer() {
    let geometry = unlimited_variant(9, 9, 10, 2, 2);
    let frames = Frames::new(&geometry);
    for_each_random_position(&geometry, |position| {
        let indices = frames.action_indices(Frame::of_mover(position, false));
        for favorite in position.legal_actions(&geometry).into_iter().step_by(17) {
            let mut logits = vec![0.0; geometry.action_count()];
            logits[indices[geometry.action_index(favorite)]] = 9.0;
            let evaluation = evaluation_from_logits(&geometry, &frames, position, &logits, 0.25);
            let total: f32 = evaluation.priors.iter().map(|&(_, prior)| prior).sum();
            let best = evaluation.priors.iter().max_by(|first, second| first.1.total_cmp(&second.1));
            assert!((total - 1.0).abs() < 1e-4);
            assert_eq!(best.map(|&(action, _)| action), Some(favorite));
        }
    });
}

#[test]
fn the_mover_always_heads_for_the_top_row() {
    let geometry = unlimited_variant(9, 9, 10, 2, 2);
    let after_one_move = Position::initial(&geometry).after(&geometry, Action::Pawn(13));
    let squares = geometry.square_count();
    for position in [Position::initial(&geometry), after_one_move] {
        let planes = planes(&geometry, &position, false);
        assert_eq!(planes[..squares].iter().position(|&value| value == 1.0), Some(4));
        let own_distances = &planes[6 * squares..7 * squares];
        assert!(own_distances[72..].iter().all(|&distance| distance == 0.0));
    }
}

#[test]
fn packed_positions_are_restored() {
    for geometry in variants() {
        for_each_random_position(&geometry, |position| {
            assert_eq!(unpack(&geometry, &pack(position)), Ok(*position));
        });
    }
}
