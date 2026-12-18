"""Tiny OpenAI-compatible chat client for the oMLX server. Credentials come from the environment only."""

from __future__ import annotations

import json
import os
import re
import urllib.request

MODEL = "Qwen3.5-4B-SOMPOA-heresy-v2-4bit"
_THINK = re.compile(r"<think>.*?</think>", re.DOTALL)


class DraftingUnavailable(Exception):
    """Raised when the oMLX endpoint or key is not configured."""


def ask(prompt: str, max_tokens: int = 300) -> str:
    base, key = os.environ.get("OMLX_BASE_URL"), os.environ.get("OMLX_API_KEY")
    if not base or not key:
        raise DraftingUnavailable("set OMLX_BASE_URL and OMLX_API_KEY (source ~/.config/omlx-mac.env)")
    body = json.dumps(
        {"model": MODEL, "max_tokens": max_tokens, "temperature": 0.4,
         "messages": [{"role": "user", "content": prompt + " /no_think"}]}
    ).encode()
    request = urllib.request.Request(
        f"{base}/chat/completions", body, {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}
    )
    with urllib.request.urlopen(request, timeout=120) as response:
        text = json.load(response)["choices"][0]["message"]["content"]
    return _THINK.sub("", text).strip()
