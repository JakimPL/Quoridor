use rand::Rng;
use rand_distr::{Distribution, Gamma};

use crate::search::Evaluation;

pub fn with_noise(mut evaluation: Evaluation, share: f32, concentration: f32, random: &mut impl Rng) -> Evaluation {
    let shape = concentration / evaluation.priors.len() as f32;
    let gamma = Gamma::new(shape, 1.0).expect("the noise concentration must be positive");
    let draws: Vec<f32> = evaluation.priors.iter().map(|_| gamma.sample(random)).collect();
    let total = draws.iter().sum::<f32>().max(f32::MIN_POSITIVE);
    for ((_, prior), draw) in evaluation.priors.iter_mut().zip(draws) {
        *prior += share * (draw / total - *prior);
    }
    evaluation
}
