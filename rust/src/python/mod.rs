mod arrays;
mod game;
mod neural;
mod search;
mod search_pool;
mod self_play;
mod variant;

use pyo3::pymodule;

#[pymodule]
mod _engine {
    #[pymodule_export]
    use super::game::{Game, OutcomeKind, WallRule};
    #[pymodule_export]
    use super::neural::{encode_positions, limit_threads};
    #[pymodule_export]
    use super::search::Search;
    #[pymodule_export]
    use super::search_pool::SearchPool;
    #[pymodule_export]
    use super::self_play::{SelfPlay, SelfPlayRecord};
    #[pymodule_export]
    use super::variant::Variant;
    #[pymodule_export]
    const PACKED_LENGTH: usize = crate::neural::PACKED_LENGTH;
    #[pymodule_export]
    const PLANE_COUNT: usize = crate::neural::PLANE_COUNT;
}
