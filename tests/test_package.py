import tomllib

import pytest

import quoridor


def test_version_matches_project_metadata(pytestconfig: pytest.Config) -> None:
    project = tomllib.loads((pytestconfig.rootpath / "pyproject.toml").read_text(encoding="utf-8"))
    assert quoridor.__version__ == project["project"]["version"]
