from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class NetworkSettings(BaseModel):
    """The shape of a network. A larger one judges better and answers more slowly."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    channels: int = Field(ge=4)
    blocks: int = Field(ge=1)
    blocks_between_pooling: int = Field(ge=1)
    value_channels: int = Field(ge=1)
