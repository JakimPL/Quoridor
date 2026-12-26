from __future__ import annotations

from pathlib import Path

import torch
from pydantic import BaseModel, ConfigDict
from torch import Tensor

from quoridor.game import GameConfiguration
from quoridor.model.network import PolicyValueNetwork
from quoridor.model.settings import NetworkSettings


class ModelDescription(BaseModel):
    """What a model file says about its network: the game it plays, its shape, and its age."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    configuration: GameConfiguration
    network: NetworkSettings
    iteration: int


class Model:
    """A network with everything needed to use it, kept in a single file."""

    def __init__(self, description: ModelDescription, network: PolicyValueNetwork) -> None:
        self.description = description
        self.network = network

    @classmethod
    def load(cls, path: Path) -> Model:
        content = torch.load(path, map_location="cpu", weights_only=True)
        description = ModelDescription.model_validate_json(content["description"])
        network = PolicyValueNetwork(description.configuration, description.network)
        network.load_state_dict(content["weights"])
        return cls(description, network)

    def save(self, path: Path) -> None:
        weights: dict[str, Tensor] = {name: tensor.cpu() for name, tensor in self.network.state_dict().items()}
        save_completely({"description": self.description.model_dump_json(), "weights": weights}, path)


def save_completely(content: dict[str, object], path: Path) -> None:
    """Write a file so that an interruption leaves the previous version in place."""
    unfinished = path.with_suffix(f"{path.suffix}.part")
    torch.save(content, unfinished)
    unfinished.replace(path)
