import json
import logging
import httpx
from src.config import settings
from src.llm.models import ExtractedBatch
from src.llm.prompts import SYSTEM_PROMPT, USER_PROMPT_TEMPLATE

logger = logging.getLogger(__name__)

DEEPSEEK_API_URL = "https://api.deepseek.com/v1/chat/completions"


def _build_messages(events_text: str) -> list[dict]:
    prompt = USER_PROMPT_TEMPLATE.format(events_text=events_text)
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": prompt},
    ]


def _parse_response(content: str) -> ExtractedBatch:
    try:
        data = json.loads(content)
        return ExtractedBatch(**data)
    except (json.JSONDecodeError, Exception) as e:
        logger.warning("Failed to parse LLM response: %s", e)
        return ExtractedBatch(markets=[])


async def extract_batch(events_text: str) -> ExtractedBatch:
    try:
        messages = _build_messages(events_text)
        payload = {
            "model": settings.llm_model,
            "messages": messages,
            "temperature": 0.1,
            "max_tokens": 4096,
            "response_format": {"type": "json_object"},
        }
        headers = {
            "Authorization": f"Bearer {settings.deepseek_api_key}",
            "Content-Type": "application/json",
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(DEEPSEEK_API_URL, json=payload, headers=headers)
            resp.raise_for_status()
            body = resp.json()
            content = body["choices"][0]["message"]["content"]
            return _parse_response(content)
    except Exception as e:
        logger.warning("LLM extraction failed: %s", e)
        return ExtractedBatch(markets=[])
