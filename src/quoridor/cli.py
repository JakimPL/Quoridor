from __future__ import annotations

import argparse
from collections.abc import Sequence
from typing import Final

import uvicorn

from quoridor import __version__
from quoridor.api import create_app
from quoridor.paths import WEB_PAGE_DIRECTORY

LOCAL_HOST: Final = "127.0.0.1"
DEFAULT_PORT: Final = 8765


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="quoridor")
    parser.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    commands = parser.add_subparsers(dest="command")
    play = commands.add_parser("play", help="start the game and open it at a local address")
    play.add_argument("--port", type=int, default=DEFAULT_PORT, help="port of the local address")
    return parser


def main(arguments: Sequence[str] | None = None) -> int:
    parser = build_parser()
    options = parser.parse_args(arguments)
    if options.command == "play":
        uvicorn.run(create_app(WEB_PAGE_DIRECTORY), host=LOCAL_HOST, port=options.port)
    else:
        parser.print_help()
    return 0
