mod game;
mod search;
mod variant;

use pyo3::pymodule;

#[pymodule]
mod _engine {
    #[pymodule_export]
    use super::game::{Game, OutcomeKind, WallRule};
    #[pymodule_export]
    use super::search::Search;
    #[pymodule_export]
    use super::variant::Variant;
}
