use std::ops::Range;

use super::{Evaluation, SearchSettings};
use crate::action::Action;

pub type EdgeId = usize;
type NodeId = u32;

#[derive(Clone, Debug)]
struct Node {
    edges: Range<EdgeId>,
    value_for_mover: f32,
}

#[derive(Clone, Copy, Debug)]
pub struct Edge {
    pub action: Action,
    pub visits: u32,
    waiting: u32,
    prior: f32,
    total_value: f32,
    child: Option<NodeId>,
}

impl Edge {
    pub fn mean_value(&self) -> Option<f32> {
        (self.visits > 0).then(|| self.total_value / self.visits as f32)
    }

    fn expected_visits(&self) -> u32 {
        self.visits + self.waiting
    }

    fn cautious_value(&self) -> Option<f32> {
        let visits = self.expected_visits();
        (visits > 0).then(|| (self.total_value - self.waiting as f32) / visits as f32)
    }
}

#[derive(Clone, Debug, Default)]
pub struct Tree {
    nodes: Vec<Node>,
    edges: Vec<Edge>,
    is_root_waiting: bool,
}

impl Tree {
    pub fn root(&self) -> Option<NodeId> {
        (!self.nodes.is_empty()).then_some(0)
    }

    pub fn edge(&self, edge: EdgeId) -> &Edge {
        &self.edges[edge]
    }

    pub fn child(&self, edge: EdgeId) -> Option<NodeId> {
        self.edges[edge].child
    }

    pub fn edge_ids(&self, node: NodeId) -> Range<EdgeId> {
        self.nodes[node as usize].edges.clone()
    }

    pub fn root_visits(&self) -> Vec<(Action, u32)> {
        self.root_edges().filter(|edge| edge.visits > 0).map(|edge| (edge.action, edge.visits)).collect()
    }

    pub fn root_value(&self) -> f32 {
        let visits: u32 = self.root_edges().map(|edge| edge.visits).sum();
        let total: f32 = self.root_edges().map(|edge| edge.total_value).sum();
        if visits > 0 { total / visits as f32 } else { 0.0 }
    }

    fn root_edges(&self) -> impl Iterator<Item = &Edge> {
        self.root().into_iter().flat_map(|root| self.edge_ids(root)).map(|edge| &self.edges[edge])
    }

    pub fn add_node(&mut self, parent: Option<EdgeId>, evaluation: &Evaluation) {
        let node = self.nodes.len() as NodeId;
        let first_edge = self.edges.len();
        self.edges.extend(evaluation.priors.iter().map(|&(action, prior)| Edge {
            action,
            visits: 0,
            waiting: 0,
            prior,
            total_value: 0.0,
            child: None,
        }));
        self.nodes.push(Node { edges: first_edge..self.edges.len(), value_for_mover: evaluation.value_for_mover });
        if let Some(parent) = parent {
            self.edges[parent].child = Some(node);
        }
    }

    pub fn most_promising_edge(&self, node: NodeId, settings: &SearchSettings) -> Option<EdgeId> {
        let visits: u32 = self.edge_ids(node).map(|edge| self.edges[edge].expected_visits()).sum();
        let exploration = settings.exploration * ((visits + 1) as f32).sqrt();
        let value_if_unvisited = self.nodes[node as usize].value_for_mover - settings.unvisited_penalty;
        let promise = |edge: &Edge| {
            let bonus = exploration * edge.prior / (edge.expected_visits() + 1) as f32;
            edge.cautious_value().unwrap_or(value_if_unvisited) + bonus
        };
        self.edge_ids(node)
            .max_by(|&first, &second| promise(&self.edges[first]).total_cmp(&promise(&self.edges[second])))
    }

    pub fn is_waiting_at_end_of(&self, path: &[EdgeId]) -> bool {
        path.last().map_or(self.is_root_waiting, |&edge| self.edges[edge].waiting > 0)
    }

    pub fn start_waiting(&mut self, path: &[EdgeId]) {
        self.is_root_waiting |= path.is_empty();
        path.iter().for_each(|&edge| self.edges[edge].waiting += 1);
    }

    pub fn stop_waiting(&mut self, path: &[EdgeId]) {
        self.is_root_waiting &= !path.is_empty();
        path.iter().for_each(|&edge| self.edges[edge].waiting -= 1);
    }

    pub fn record(&mut self, path: &[EdgeId], value_for_player_at_end: f32) {
        let mut value = value_for_player_at_end;
        for &edge in path.iter().rev() {
            value = -value;
            self.edges[edge].visits += 1;
            self.edges[edge].total_value += value;
        }
    }
}
