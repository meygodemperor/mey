from fastapi import APIRouter, Depends
from pydantic import BaseModel
from src.auth import require_admin
from src.heroes.matchers import match_all_patterns

router = APIRouter(prefix="/heroes", tags=["heroes"])


class DetectRequest(BaseModel):
    text: str


class DetectedHero(BaseModel):
    name: str
    hero_type: str
    source_text: str


class DetectResponse(BaseModel):
    heroes: list[DetectedHero]


@router.post("/detect")
async def detect_heroes(req: DetectRequest, user: dict = Depends(require_admin)):
    matches = match_all_patterns(req.text)
    heroes = [
        DetectedHero(name=m.display_name, hero_type=m.hero_type, source_text=m.source_text)
        for m in matches
    ]
    return DetectResponse(heroes=heroes)
