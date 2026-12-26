use std::ops::Range;

use super::Evaluation;
use crate::action::Action;

const EXPLORATION: f32 = 1.6;
const UNVISITED_PENALTY: f32 = 0.2;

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
    prior: f32,
    total_value: f32,
    child: Option<NodeId>,
}

impl Edge {
    pub fn mean_value(&self) -> Option<f32> {
        (self.visits > 0).then(|| self.total_value / self.visits as f32)
    }
}

#[derive(Clone, Debug, Default)]
pub struct Tree {
    nodes: Vec<Node>,
    edges: Vec<Edge>,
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

    pub fn add_node(&mut self, parent: Option<EdgeId>, evaluation: &Evaluation) {
        let node = self.nodes.len() as NodeId;
        let first_edge = self.edges.len();
        self.edges.extend(evaluation.priors.iter().map(|&(action, prior)| Edge {
            action,
            visits: 0,
            prior,
            total_value: 0.0,
            child: None,
        }));
        self.nodes.push(Node { edges: first_edge..self.edges.len(), value_for_mover: evaluation.value_for_mover });
        if let Some(parent) = parent {
            self.edges[parent].child = Some(node);
        }
    }

    pub fn most_promising_edge(&self, node: NodeId) -> Option<EdgeId> {
        let visits: u32 = self.edge_ids(node).map(|edge| self.edges[edge].visits).sum();
        let exploration = EXPLORATION * ((visits + 1) as f32).sqrt();
        let value_if_unvisited = self.nodes[node as usize].value_for_mover - UNVISITED_PENALTY;
        let promise = |edge: &Edge| {
            let bonus = exploration * edge.prior / (edge.visits + 1) as f32;
            edge.mean_value().unwrap_or(value_if_unvisited) + bonus
        };
        self.edge_ids(node)
            .max_by(|&first, &second| promise(&self.edges[first]).total_cmp(&promise(&self.edges[second])))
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
