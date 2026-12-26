from __future__ import annotations

from typing import NamedTuple

import numpy as np
import torch
from numpy.typing import NDArray
from torch import Tensor

from quoridor.model.network import PolicyValueNetwork


class NetworkAnswers(NamedTuple):
    logits: NDArray[np.float32]
    values: NDArray[np.float32]


class PendingAnswers(NamedTuple):
    """Answers a graphics card may still be computing. Finishing waits for them."""

    logits: Tensor
    values: Tensor

    def finish(self) -> NetworkAnswers:
        return NetworkAnswers(self.logits.float().cpu().numpy(), self.values.float().cpu().numpy())


class NetworkEvaluator:
    """Runs a network for searches, on any device.

    `start` returns at once on a graphics card, so the processor can prepare the next batch.
    """

    def __init__(self, network: PolicyValueNetwork, device: torch.device, uses_half_precision: bool) -> None:
        self._network = network.to(device).eval()
        self._device = device
        self._uses_half_precision = uses_half_precision

    @torch.inference_mode()
    def start(self, planes: NDArray[np.float32]) -> PendingAnswers:
        batch = torch.from_numpy(planes).to(self._device, non_blocking=True)
        with torch.autocast(self._device.type, dtype=torch.bfloat16, enabled=self._uses_half_precision):
            logits, values = self._network(batch)
        return PendingAnswers(logits, values)

    def evaluate(self, planes: NDArray[np.float32]) -> NetworkAnswers:
        return self.start(planes).finish()
