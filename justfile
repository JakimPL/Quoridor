set default-list := true

[group("setup")]
install torch="cpu": install-page
    uv sync --extra {{ torch }}
    uv run pre-commit install --hook-type pre-commit --hook-type pre-push

[group("setup")]
install-page:
    pnpm --dir web install --frozen-lockfile

[group("page")]
build-page:
    pnpm --dir web build

[group("page")]
develop-page:
    pnpm --dir web dev

[group("page")]
format-page:
    pnpm --dir web format

[group("page")]
lint-page:
    pnpm --dir web check-format
    pnpm --dir web lint
    pnpm --dir web check-types

[group("page")]
test-page:
    pnpm --dir web test

[group("page")]
test-page-in-browser: build-page
    pnpm --dir web test-browser

[group("page")]
check-page: lint-page test-page test-page-in-browser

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
