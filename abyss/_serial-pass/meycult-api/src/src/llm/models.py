from pydantic import BaseModel, Field, field_validator
from typing import Literal, Any

HeroType = Literal["person", "nation", "sports_team", "crypto", "corporation", "organization"]
Category = Literal["POLITICS", "TECH", "CRYPTO", "SPORTS", "CULTURE", "WORLD", "FINANCE", "SCIENCE", "AI", "GAMING", "ENTERTAINMENT"]


class ExtractedHero(BaseModel):
    name: str = Field(description="Full entity name")
    hero_type: str = Field(alias="type", default="person", description="Type classification (type field in JSON)")
    role: str | None = Field(default=None, description="Role for persons")
    ticker: str | None = Field(default=None, description="Ticker for crypto/corps")
    source_text: str = Field(default="", description="Text fragment that identified this entity")

    model_config = {"populate_by_name": True}

    @field_validator("hero_type", mode="before")
    @classmethod
    def normalize_hero_type(cls, v: Any) -> str:
        valid = {"person", "nation", "sports_team", "crypto", "corporation", "organization"}
        if isinstance(v, str) and v.lower() in valid:
            return v.lower()
        return "person"


class ExtractedQuest(BaseModel):
    question: str
    description: str = ""
    category: str = Field(default="POLITICS", alias="category")
    heroes: list[ExtractedHero] = []
    is_world_quest: bool = False
    confidence: int = Field(default=50, ge=0, le=100)
    tags: list[str] = []
    condition_id: str = ""

    model_config = {"populate_by_name": True}


class ExtractedBatch(BaseModel):
    markets: list[ExtractedQuest] = []
