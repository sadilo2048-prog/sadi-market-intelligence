"""Read-only connectivity checks for public Iranian market-data sources."""
from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from threading import Lock
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

_CACHE_SECONDS = 60
_cache_lock = Lock()
_cached_at = 0.0
_cached_result: dict | None = None


def _check_tsetmc() -> dict:
    url = "https://cdn.tsetmc.com/api/Instrument/GetInstrumentSearch/" + quote("فولاد")
    request = Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; SadiMarketIntelligence/0.1)",
            "Accept": "application/json, text/plain, */*",
            "Referer": "https://www.tsetmc.com/",
        },
    )
    started = time.monotonic()
    try:
        with urlopen(request, timeout=7) as response:
            status_code = response.status
            payload = response.read(512_000)
        elapsed_ms = round((time.monotonic() - started) * 1000)
        parsed = json.loads(payload.decode("utf-8-sig"))
        if not isinstance(parsed, (dict, list)):
            raise ValueError("Unexpected JSON response")
        return {
            "source": "TSETMC",
            "ok": 200 <= status_code < 300,
            "http_status": status_code,
            "latency_ms": elapsed_ms,
            "checked_at": datetime.now(timezone.utc).isoformat(),
            "message": "اتصال برقرار است؛ پاسخ JSON دریافت شد." if status_code == 200 else "پاسخ غیرمنتظره از منبع دریافت شد.",
        }
    except HTTPError as exc:
        return {
            "source": "TSETMC",
            "ok": False,
            "http_status": exc.code,
            "latency_ms": round((time.monotonic() - started) * 1000),
            "checked_at": datetime.now(timezone.utc).isoformat(),
            "message": "منبع درخواست سرور را نپذیرفت." if exc.code in (403, 429) else "منبع خطای HTTP برگرداند.",
        }
    except (URLError, TimeoutError, OSError, ValueError, UnicodeError) as exc:
        reason = getattr(exc, "reason", None)
        message = "اتصال به منبع برقرار نشد یا پاسخ معتبر نبود."
        if isinstance(reason, TimeoutError) or isinstance(exc, TimeoutError):
            message = "مهلت اتصال به منبع تمام شد."
        return {
            "source": "TSETMC",
            "ok": False,
            "http_status": None,
            "latency_ms": round((time.monotonic() - started) * 1000),
            "checked_at": datetime.now(timezone.utc).isoformat(),
            "message": message,
        }


def probe_sources() -> dict:
    """Probe TSETMC from the API host; cache results briefly to avoid excess traffic."""
    global _cached_at, _cached_result
    with _cache_lock:
        now = time.monotonic()
        if _cached_result is None or now - _cached_at >= _CACHE_SECONDS:
            result = _check_tsetmc()
            _cached_result = {
                "data_mode": "sample",
                "warning": "این بررسی فقط دسترسی شبکه را می‌سنجد؛ تا زمان اتصال و اعتبارسنجی داده‌ها، اطلاعات برنامه نمونه باقی می‌ماند.",
                "checked_at": result["checked_at"],
                "sources": [result],
            }
            _cached_at = now
        return _cached_result
