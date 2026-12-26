from __future__ import annotations

import torch

from quoridor._engine import PLANE_COUNT
from quoridor.game import ActionCodec, GameConfiguration, Orientation, PawnMove
from quoridor.model import NetworkSettings, PolicyValueNetwork
from quoridor.model.network import PolicyHead

POSITIONS = 3


def test_every_position_gets_ratings_and_a_value(
    configuration: GameConfiguration, network_settings: NetworkSettings
) -> None:
    network = PolicyValueNetwork(configuration, network_settings)
    logits, values = network(torch.rand(POSITIONS, PLANE_COUNT, configuration.height, configuration.width))
    assert logits.shape == (POSITIONS, ActionCodec(configuration).action_count)
    assert values.shape == (POSITIONS,)
    assert torch.all(values.abs() <= 1)


def test_actions_are_rated_at_their_own_square(configuration: GameConfiguration) -> None:
    head = PolicyHead(configuration, channels=3)
    with torch.no_grad():
        head.mix.project.weight.zero_()
        head.mix.project.bias.zero_()
        head.rate.weight.copy_(torch.eye(3)[:, :, None, None])
        assert head.rate.bias is not None
        head.rate.bias.zero_()
    squares = configuration.height * configuration.width
    features = torch.arange(3 * squares, dtype=torch.float).view(1, 3, configuration.height, configuration.width)
    (ratings,) = head(features)

    codec = ActionCodec(configuration)
    for index, rating in enumerate(ratings.tolist()):
        action = codec.decode(index)
        if isinstance(action, PawnMove):
            plane, square = 0, action.target
        else:
            plane, square = 1 if action.orientation == Orientation.HORIZONTAL else 2, action.anchor
        assert rating == features[0, plane, square.row, square.column]
