import json
import inspect

from django.conf import settings
from openai import OpenAI

from .prompts import MASTER_PROMPT, PROMPT_VERSION


class OpenAIIntangiblesClient:
    def __init__(self) -> None:
        if not settings.OPENAI_API_KEY:
            raise ValueError("OPENAI_API_KEY no configurada")
        self.client = OpenAI(api_key=settings.OPENAI_API_KEY)

    def analyze(self, company_name: str, version: str, answers_json: dict) -> dict:
        payload = {
            "company_name": company_name,
            "version": version,
            "prompt_version": PROMPT_VERSION,
            "answers_json": answers_json,
        }

        create_kwargs = {
            "model": settings.OPENAI_MODEL,
            "input": [
                {"role": "system", "content": [{"type": "input_text", "text": MASTER_PROMPT}]},
                {
                    "role": "user",
                    "content": [{"type": "input_text", "text": json.dumps(payload, ensure_ascii=False)}],
                },
            ],
        }

        signature = inspect.signature(self.client.responses.create)
        if "response_format" in signature.parameters:
            create_kwargs["response_format"] = {"type": "json_object"}
        else:
            create_kwargs["text"] = {"format": {"type": "json_object"}}

        response = self.client.responses.create(**create_kwargs)

        text = response.output_text
        if not text:
            raise ValueError("La API de OpenAI no devolvió contenido")

        parsed = json.loads(text)
        return parsed
