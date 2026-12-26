set default-list := true

[group("setup")]
install:
    uv sync
    uv run pre-commit install --hook-type pre-commit --hook-type pre-push

[group("quality")]
format:
    uv run isort src tests scripts
    uv run black src tests scripts
    cargo fmt --manifest-path rust/Cargo.toml

[group("quality")]
lint:
    uv run isort --check-only src tests scripts
    uv run black --check src tests scripts
    uv run pylint src
    uv run mypy
    cargo fmt --manifest-path rust/Cargo.toml --check
    cargo clippy --manifest-path rust/Cargo.toml --all-targets --features python

[group("quality")]
test: test-engine
    uv run pytest -n auto

[group("quality")]
test-engine:
    cargo test --manifest-path rust/Cargo.toml --release

[group("quality")]
benchmark:
    cargo run --manifest-path rust/Cargo.toml --release --example benchmark

[group("quality")]
coverage:
    uv run pytest --cov --cov-report=term-missing

[group("quality")]
check: lint test-engine coverage
