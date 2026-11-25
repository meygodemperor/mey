from pydantic import BaseModel
from typing import Literal


class QuestCreate(BaseModel):
    question: str
    description: str | None = None
    category: str = "POLITICS"
    hero_ids: list[str] = []
    condition_id: str = ""
    source_url: str = ""
    confidence: int = 50
    tags: list[str] = []


class QuestUpdate(BaseModel):
    question: str | None = None
    description: str | None = None
    category: str | None = None
    status: str | None = None
    volume: int | None = None
    engagement: int | None = None
    hero_ids: list[str] | None = None
    confidence: int | None = None
