from __future__ import annotations

import torch
from torch import Tensor, nn

from quoridor._engine import PLANE_COUNT
from quoridor.game import GameConfiguration
from quoridor.model.settings import NetworkSettings


class GlobalPooling(nn.Module):
    """Adds a summary of the whole board to every square, so that distant walls count at once."""

    def __init__(self, channels: int) -> None:
        super().__init__()
        self.project = nn.Linear(2 * channels, channels)

    def forward(self, features: Tensor) -> Tensor:
        summary: Tensor = self.project(summarize_board(features))
        return features + summary[:, :, None, None]


class ResidualBlock(nn.Module):
    def __init__(self, channels: int, has_pooling: bool) -> None:
        super().__init__()
        self.body = nn.Sequential(
            nn.Conv2d(channels, channels, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(channels),
            nn.ReLU(),
            GlobalPooling(channels) if has_pooling else nn.Identity(),
            nn.Conv2d(channels, channels, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(channels),
        )

    def forward(self, features: Tensor) -> Tensor:
        return torch.relu(features + self.body(features))


class PolicyHead(nn.Module):
    """Rates every action, in the order the engine numbers them.

    Three planes hold pawn targets, horizontal walls, and vertical walls. A wall is rated at the
    square of its anchor, so the squares where no wall fits are cut away.
    """

    def __init__(self, configuration: GameConfiguration, channels: int) -> None:
        super().__init__()
        self.mix = GlobalPooling(channels)
        self.rate = nn.Conv2d(channels, 3, kernel_size=1)
        self.wall_starts_across = configuration.width - configuration.wall_length + 1
        self.wall_starts_up = configuration.height - configuration.wall_length + 1

    def forward(self, features: Tensor) -> Tensor:
        pawn_targets, horizontal_walls, vertical_walls = self.rate(torch.relu(self.mix(features))).unbind(dim=1)
        ratings = [
            pawn_targets,
            horizontal_walls[:, :-1, : self.wall_starts_across],
            vertical_walls[:, : self.wall_starts_up, :-1],
        ]
        return torch.cat([rating.flatten(start_dim=1) for rating in ratings], dim=1)


class ValueHead(nn.Module):
    """Estimates the result for the player to move, from -1 for a loss to 1 for a win."""

    def __init__(self, channels: int, value_channels: int) -> None:
        super().__init__()
        self.reduce = nn.Conv2d(channels, value_channels, kernel_size=1)
        self.judge = nn.Sequential(
            nn.Linear(2 * value_channels, value_channels), nn.ReLU(), nn.Linear(value_channels, 1), nn.Tanh()
        )

    def forward(self, features: Tensor) -> Tensor:
        judgment: Tensor = self.judge(summarize_board(torch.relu(self.reduce(features))))
        return judgment.squeeze(dim=1)


class PolicyValueNetwork(nn.Module):
    """Suggests moves and estimates the result of a position seen by the player to move."""

    def __init__(self, configuration: GameConfiguration, settings: NetworkSettings) -> None:
        super().__init__()
        self.entry = nn.Sequential(
            nn.Conv2d(PLANE_COUNT, settings.channels, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(settings.channels),
            nn.ReLU(),
        )
        self.trunk = nn.Sequential(
            *(
                ResidualBlock(settings.channels, has_pooling=number % settings.blocks_between_pooling == 0)
                for number in range(1, settings.blocks + 1)
            )
        )
        self.policy_head = PolicyHead(configuration, settings.channels)
        self.value_head = ValueHead(settings.channels, settings.value_channels)

    def forward(self, planes: Tensor) -> tuple[Tensor, Tensor]:
        features = self.trunk(self.entry(planes))
        return self.policy_head(features), self.value_head(features)


def summarize_board(features: Tensor) -> Tensor:
    return torch.cat([features.mean(dim=(2, 3)), features.amax(dim=(2, 3))], dim=1)
