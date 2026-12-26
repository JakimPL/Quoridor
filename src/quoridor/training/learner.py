from __future__ import annotations

from typing import NamedTuple

import torch
from torch import Tensor
from torch.optim.swa_utils import AveragedModel, get_ema_multi_avg_fn
from tqdm import tqdm

from quoridor.model import PolicyValueNetwork
from quoridor.training.replay import Batch, ReplayWindow
from quoridor.training.settings import LearningSettings

LearnerState = dict[str, dict[str, object]]


class Losses(NamedTuple):
    policy: float
    value: float


class Learner:
    """Improves a network from recorded turns and keeps the averaged weights that play the games."""

    def __init__(self, network: PolicyValueNetwork, settings: LearningSettings, device: torch.device) -> None:
        self._settings = settings
        self._device = device
        self._network = network.to(device)
        self._averaged = AveragedModel(
            self._network, multi_avg_fn=get_ema_multi_avg_fn(settings.averaging_decay), use_buffers=True
        )
        self._optimizer = torch.optim.AdamW(
            self._network.parameters(), lr=settings.learning_rate, weight_decay=settings.weight_decay
        )

    @property
    def averaged_network(self) -> PolicyValueNetwork:
        network = self._averaged.module
        if not isinstance(network, PolicyValueNetwork):
            raise TypeError("the averaged network must keep its type")
        return network

    def learn(self, window: ReplayWindow, steps: int) -> Losses:
        """Take a number of learning steps and return the average losses."""
        self._network.train()
        totals = torch.zeros(2, device=self._device)
        for _ in tqdm(range(steps), desc="Learning", leave=False, disable=None):
            totals += self._step(window.draw(self._settings.batch_size))
        policy, value = (totals / steps).tolist()
        return Losses(policy, value)

    def state(self) -> LearnerState:
        return {
            "network": self._network.state_dict(),
            "averaged": self._averaged.state_dict(),
            "optimizer": self._optimizer.state_dict(),
        }

    def restore(self, state: LearnerState) -> None:
        self._network.load_state_dict(state["network"])
        self._averaged.load_state_dict(state["averaged"])
        self._optimizer.load_state_dict(state["optimizer"])

    def _step(self, batch: Batch) -> Tensor:
        planes, visit_shares, results, search_values = (tensor.to(self._device) for tensor in batch)
        logits, values = self._network(planes)
        targets = torch.lerp(results, search_values, self._settings.search_value_share)
        policy_loss = torch.nn.functional.cross_entropy(logits, visit_shares)
        value_loss = torch.nn.functional.mse_loss(values, targets)

        self._optimizer.zero_grad(set_to_none=True)
        (policy_loss + self._settings.value_weight * value_loss).backward()
        self._optimizer.step()
        self._averaged.update_parameters(self._network)
        return torch.stack([policy_loss.detach(), value_loss.detach()])
