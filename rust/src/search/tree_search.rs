use super::{Evaluator, Line, SearchError, SearchSettings, TreeWalk, Visit};
use crate::game::Game;
use crate::geometry::Geometry;

pub struct Search<E> {
    walk: TreeWalk,
    evaluator: E,
    simulations: usize,
}

impl<E: Evaluator> Search<E> {
    pub fn new(game: Game, evaluator: E, settings: SearchSettings) -> Result<Self, SearchError> {
        let mut search = Self { walk: TreeWalk::new(game, settings)?, evaluator, simulations: 0 };
        search.simulate();
        Ok(search)
    }

    pub fn geometry(&self) -> &Geometry {
        self.walk.game().geometry()
    }

    pub fn simulations(&self) -> usize {
        self.simulations
    }

    pub fn best_lines(&self, count: usize, longest: usize) -> Vec<Line> {
        self.walk.tree().best_lines(count, longest)
    }

    pub fn run(&mut self, simulations: usize) {
        for _ in 0..simulations {
            self.simulate();
        }
        self.simulations += simulations;
    }

    fn simulate(&mut self) {
        if let Visit::Waiting(leaf) = self.walk.visit() {
            let evaluation = self.evaluator.evaluate(self.walk.game().geometry(), &leaf.position);
            self.walk.resolve(&leaf, &evaluation);
        }
    }
}
