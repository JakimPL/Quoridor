from __future__ import annotations

import random
from collections.abc import Collection

from quoridor.game import Action, GameConfiguration, WallPlacement
from quoridor.game.notation import format_action


def unlimited_configuration(
    *, width: int, height: int, walls_per_player: int, wall_length: int, players: int
) -> GameConfiguration:
    """Describe a variant whose games end only with a win."""
    return GameConfiguration(
        width=width,
        height=height,
        walls_per_player=walls_per_player,
        wall_length=wall_length,
        players=players,
        repetition_limit=None,
        move_limit=None,
    )


def choose_action(generator: random.Random, actions: Collection[Action]) -> Action:
    """Pick a random action, with walls preferred so that routes become scarce."""
    ordered = sorted(actions, key=format_action)
    walls = [action for action in ordered if isinstance(action, WallPlacement)]
    return generator.choice(walls if walls and generator.random() < 0.6 else ordered)
