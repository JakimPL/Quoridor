use crate::search::SearchSettings;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SelfPlaySettings {
    pub parallel_games: usize,
    pub waiting_per_game: usize,
    pub full_simulations: usize,
    pub quick_simulations: usize,
    pub full_search_share: f32,
    pub varied_moves: usize,
    pub noise_share: f32,
    pub noise_concentration: f32,
    pub search: SearchSettings,
}
