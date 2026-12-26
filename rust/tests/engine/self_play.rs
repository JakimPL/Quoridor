use std::sync::Arc;

use quoridor_engine::game::Outcome;
use quoridor_engine::search::{RaceEvaluator, RaceWeights, SearchSettings};
use quoridor_engine::self_play::{FinishedGame, SelfPlay, SelfPlaySettings};

use crate::variants::limited_variant;

const ENOUGH_GAMES: usize = 40;

fn settings() -> SelfPlaySettings {
    SelfPlaySettings {
        parallel_games: 16,
        waiting_per_game: 4,
        full_simulations: 60,
        quick_simulations: 12,
        full_search_share: 0.5,
        varied_moves: 6,
        noise_share: 0.25,
        noise_concentration: 10.0,
        search: SearchSettings::TUNED_FOR_PLAY,
    }
}

fn play(settings: SelfPlaySettings, seed: u64) -> Vec<FinishedGame> {
    let geometry = Arc::new(limited_variant(5, 5, 4, 60));
    let mut self_play = SelfPlay::new(geometry, settings, seed).expect("the variant must have two players");
    let evaluator = RaceEvaluator::new(RaceWeights::TUNED);
    while self_play.finished_count() < ENOUGH_GAMES {
        assert!(!self_play.gather().is_empty());
        self_play.provide_from(&evaluator);
    }
    self_play.take_finished()
}

#[test]
fn games_are_played_to_their_end() {
    let games = play(settings(), 1);
    assert!(games.iter().all(|game| game.outcome != Outcome::Ongoing));
    assert!(games.iter().any(|game| matches!(game.outcome, Outcome::Won(_))));
}

#[test]
fn recorded_turns_hold_full_searches_only() {
    let settings = settings();
    let games = play(settings, 2);
    let turns: Vec<_> = games.iter().flat_map(|game| &game.turns).collect();
    let moves: usize = games.iter().map(|game| game.moves_played).sum();
    let recorded_share = turns.len() as f64 / moves as f64;
    assert!((0.35..0.65).contains(&recorded_share), "{recorded_share}");
    for turn in turns {
        let visits: u32 = turn.visits.iter().map(|&(_, count)| count).sum();
        assert_eq!(visits as usize, settings.full_simulations);
        assert!((-1.0..=1.0).contains(&turn.value_for_mover));
    }
}

#[test]
fn results_are_told_from_the_side_of_the_mover() {
    for game in play(settings(), 3) {
        for turn in &game.turns {
            let expected = match game.outcome {
                Outcome::Won(winner) if winner == turn.position.side_to_move() => 1.0,
                Outcome::Won(_) => -1.0,
                _ => 0.0,
            };
            assert_eq!(game.result_for_mover_of(turn), expected);
            assert!(turn.moves_played < game.moves_played);
        }
    }
}

#[test]
fn the_same_seed_repeats_the_same_games() {
    let lengths = |seed| play(settings(), seed).iter().map(|game| game.moves_played).collect::<Vec<_>>();
    assert_eq!(lengths(4), lengths(4));
    assert_ne!(lengths(4), lengths(5));
}
