from pathlib import Path
from typing import Final

PACKAGE_DIRECTORY: Final = Path(__file__).resolve().parent
WEB_PAGE_DIRECTORY: Final = PACKAGE_DIRECTORY / "page"
