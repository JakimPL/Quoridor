use std::sync::Arc;

use quoridor_engine::action::Action;
use quoridor_engine::game::{Game, Outcome};
use quoridor_engine::position::{Position, Setup};
use quoridor_engine::search::{RaceEvaluator, RaceWeights, Search, SearchError, SearchSettings};

use crate::random_play::RandomPlayer;
use crate::variants::unlimited_variant;

type RaceSearch = Search<RaceEvaluator>;

const RANDOM_OPENING_MOVES: usize = 4;
const NARROW: f32 = 0.0;
const WIDE: f32 = 0.25;

fn start_search(game: &Game, breadth: f32) -> Result<RaceSearch, SearchError> {
    let settings = SearchSettings::TUNED_FOR_PLAY.with_breadth(breadth);
    Search::new(game.clone(), RaceEvaluator::new(RaceWeights::TUNED), settings)
}

fn small_game(pawns: [u8; 2], walls_left: [u8; 2]) -> Game {
    let geometry = Arc::new(unlimited_variant(5, 5, 5, 2, 2));
    let setup = Setup {
        horizontal_walls: Vec::new(),
        vertical_walls: Vec::new(),
        pawns: pawns.to_vec(),
        walls_left: walls_left.to_vec(),
        side_to_move: 0,
    };
    let position = Position::from_setup(&geometry, &setup).expect("the position must be legal");
    Game::from_position(geometry, position)
}

fn best_action(game: &Game, simulations: usize) -> Action {
    let mut search = start_search(game, NARROW).expect("the game must be in progress");
    search.run(simulations);
    search.best_lines(1, 1)[0].actions[0]
}

fn play_out(mut game: Game, simulations: [usize; 2]) -> Outcome {
    while game.outcome() == Outcome::Ongoing && game.moves_played() < 200 {
        let action = best_action(&game, simulations[game.position().side_to_move()]);
        game.play(action).expect("the search must pick a legal action");
    }
    game.outcome()
}

#[test]
fn takes_an_immediate_win() {
    let game = small_game([15, 9], [5, 5]);
    assert_eq!(best_action(&game, 200), Action::Pawn(20));
}

#[test]
fn stops_an_immediate_loss_with_a_wall() {
    let game = small_game([2, 9], [5, 0]);
    assert!(matches!(best_action(&game, 800), Action::Wall(_)));
}

#[test]
fn knows_a_decided_race() {
    let mut search = start_search(&small_game([15, 14], [0, 0]), NARROW).expect("the game must be in progress");
    search.run(200);
    assert!(search.best_lines(1, 1)[0].chance_to_win > 0.95);
}

#[test]
fn lines_are_ranked_and_playable() {
    let game = small_game([2, 22], [5, 5]);
    let mut search = start_search(&game, WIDE).expect("the game must be in progress");
    search.run(500);
    let lines = search.best_lines(4, 6);
    assert_eq!(lines.len(), 4);
    assert!(lines.is_sorted_by(|first, second| first.visit_share >= second.visit_share));
    for line in lines {
        let mut replay = game.clone();
        assert!((0.0..=1.0).contains(&line.chance_to_win));
        line.actions.into_iter().for_each(|action| replay.play(action).expect("every line must be legal"));
    }
}

#[test]
fn more_thinking_plays_better() {
    let mut points_for_deeper = 0.0;
    let mut games = 0.0;
    for seed in 0..12 {
        let mut opening = small_game([2, 22], [5, 5]);
        let mut random = RandomPlayer::new(seed);
        for _ in 0..RANDOM_OPENING_MOVES {
            let action = random.choose_mostly_walls(&opening.legal_actions());
            opening.play(action).expect("the opening must be legal");
        }
        for deeper in [0, 1] {
            let mut simulations = [20, 20];
            simulations[deeper] = 800;
            points_for_deeper += match play_out(opening.clone(), simulations) {
                Outcome::Won(winner) => f64::from(u8::from(winner == deeper)),
                _ => 0.5,
            };
            games += 1.0;
        }
    }
    assert!(points_for_deeper / games > 0.6, "{points_for_deeper} of {games}");
}

#[test]
fn refuses_games_it_cannot_search() {
    let four_players = Game::new(Arc::new(unlimited_variant(5, 5, 3, 2, 4)));
    assert_eq!(start_search(&four_players, NARROW).err(), Some(SearchError::PlayerCount));

    let game = small_game([2, 22], [5, 5]);
    assert_eq!(start_search(&game, 1.5).err(), Some(SearchError::Breadth));

    let mut finished = small_game([15, 9], [5, 5]);
    finished.play(Action::Pawn(20)).expect("the winning move is legal");
    assert_eq!(start_search(&finished, NARROW).err(), Some(SearchError::GameOver));
}
