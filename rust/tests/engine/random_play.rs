use quoridor_engine::action::Action;

const MULTIPLIER: u64 = 6_364_136_223_846_793_005;
const INCREMENT: u64 = 1_442_695_040_888_963_407;
const WALLS_IN_FOUR_MOVES: usize = 3;

pub struct RandomPlayer {
    state: u64,
}

impl RandomPlayer {
    pub fn new(seed: u64) -> Self {
        Self { state: seed }
    }

    pub fn choose_mostly_walls(&mut self, actions: &[Action]) -> Action {
        let walls: Vec<Action> = actions.iter().copied().filter(is_wall).collect();
        let wants_wall = self.below(4) < WALLS_IN_FOUR_MOVES;
        if wants_wall && !walls.is_empty() { self.choose(&walls) } else { self.choose(actions) }
    }

    fn choose(&mut self, actions: &[Action]) -> Action {
        actions[self.below(actions.len())]
    }

    fn below(&mut self, bound: usize) -> usize {
        self.state = self.state.wrapping_mul(MULTIPLIER).wrapping_add(INCREMENT);
        (self.state >> 33) as usize % bound
    }
}

fn is_wall(action: &Action) -> bool {
    matches!(action, Action::Wall(_))
}
