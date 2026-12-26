#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SearchSettings {
    pub exploration: f32,
    pub unvisited_penalty: f32,
    pub breadth: f32,
}

impl SearchSettings {
    pub const TUNED_FOR_PLAY: Self = Self { exploration: 1.6, unvisited_penalty: 0.2, breadth: 0.0 };

    pub fn with_breadth(self, breadth: f32) -> Self {
        Self { breadth, ..self }
    }
}
