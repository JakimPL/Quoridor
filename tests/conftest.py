from __future__ import annotations

import pytest
import torch

from quoridor._engine import limit_threads


@pytest.fixture(scope="session", autouse=True)
def single_thread_fixture() -> None:
    """Give every test worker one thread, so that parallel workers share the computer evenly."""
    limit_threads(1)
    torch.set_num_threads(1)
