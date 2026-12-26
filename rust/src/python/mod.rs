mod game;
mod variant;

use pyo3::pymodule;

#[pymodule]
mod _engine {
    #[pymodule_export]
    use super::game::{Game, OutcomeKind, WallRule};
    #[pymodule_export]
    use super::variant::Variant;
}
