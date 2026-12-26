from __future__ import annotations

from pathlib import Path

import torch

from quoridor._engine import PLANE_COUNT
from quoridor.game import GameConfiguration
from quoridor.model import Model, ModelDescription, NetworkSettings, PolicyValueNetwork


def test_a_model_is_restored_from_its_file_alone(
    tmp_path: Path, configuration: GameConfiguration, network_settings: NetworkSettings
) -> None:
    description = ModelDescription(configuration=configuration, network=network_settings, iteration=7)
    model = Model(description, PolicyValueNetwork(configuration, network_settings).eval())
    path = tmp_path / "model.pt"
    model.save(path)

    restored = Model.load(path)
    assert restored.description == description
    planes = torch.rand(2, PLANE_COUNT, configuration.height, configuration.width)
    torch.testing.assert_close(restored.network.eval()(planes), model.network(planes))
    assert list(tmp_path.iterdir()) == [path]
