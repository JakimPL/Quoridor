use std::cmp::Reverse;

use super::tree::{EdgeId, Tree};
use crate::action::Action;

#[derive(Clone, Debug, PartialEq)]
pub struct Line {
    pub actions: Vec<Action>,
    pub chance_to_win: f32,
    pub visit_share: f32,
}

impl Tree {
    pub fn best_lines(&self, count: usize, longest: usize) -> Vec<Line> {
        let Some(root) = self.root() else {
            return Vec::new();
        };
        let mut edges: Vec<EdgeId> = self.edge_ids(root).filter(|&edge| self.edge(edge).visits > 0).collect();
        edges.sort_by_key(|&edge| Reverse(self.edge(edge).visits));
        let visits: u32 = edges.iter().map(|&edge| self.edge(edge).visits).sum();
        edges.into_iter().take(count).filter_map(|edge| self.line(edge, longest, visits)).collect()
    }

    fn line(&self, edge: EdgeId, longest: usize, visits: u32) -> Option<Line> {
        let mean_value = self.edge(edge).mean_value()?;
        Some(Line {
            actions: self.continuation(edge).take(longest).collect(),
            chance_to_win: (mean_value + 1.0) / 2.0,
            visit_share: self.edge(edge).visits as f32 / visits as f32,
        })
    }

    fn continuation(&self, edge: EdgeId) -> impl Iterator<Item = Action> {
        std::iter::successors(Some(edge), |&edge| self.most_visited_reply(edge)).map(|edge| self.edge(edge).action)
    }

    fn most_visited_reply(&self, edge: EdgeId) -> Option<EdgeId> {
        self.edge_ids(self.child(edge)?)
            .filter(|&reply| self.edge(reply).visits > 0)
            .max_by_key(|&reply| self.edge(reply).visits)
    }
}
