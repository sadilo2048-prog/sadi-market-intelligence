"""Explicitly synthetic market fixtures for local/demo mode. No live exchange connection."""
from __future__ import annotations
from datetime import datetime, timedelta, timezone
import math

SYMBOLS = [
    ("فولاد", "فولاد مبارکه", "stock", 51200, 1.25, "فلزات"),
    ("فملی", "ملی صنایع مس", "stock", 73400, -0.65, "فلزات"),
    ("وبملت", "بانک ملت", "stock", 2860, 2.10, "بانک"),
    ("شستا", "سرمایه‌گذاری تأمین اجتماعی", "stock", 1180, -1.15, "سرمایه‌گذاری"),
    ("عیار", "صندوق طلای عیار", "fund", 425000, 0.85, "طلا"),
    ("اخزا۲۱۲", "اسناد خزانه اسلامی", "bond", 875000, 0.08, "اوراق بدهی"),
    ("خودرو", "ایران خودرو", "stock", 2980, 1.70, "خودرو"),
    ("اهرم", "صندوق اهرمی", "fund", 182000, -0.35, "صندوق اهرمی"),
]

def _history(price: int, change: float):
    now = datetime.now(timezone.utc)
    points = []
    for i in range(60):
        trend = (i - 59) * change * 0.0007
        wave = math.sin(i / 4.8) * 0.012 + math.cos(i / 8.2) * 0.006
        close = max(1, int(price * (1 + trend + wave)))
        points.append({"date": (now - timedelta(days=59-i)).isoformat(), "close": close})
    points[-1]["close"] = price
    return points

def get_instruments():
    rows = []
    for symbol, name, kind, price, change, sector in SYMBOLS:
        rows.append({"symbol": symbol, "name": name, "type": kind, "price": price, "change_pct": change, "sector": sector, "data_mode": "sample"})
    return rows

def get_instrument(symbol: str):
    row = next((x for x in get_instruments() if x["symbol"] == symbol), None)
    if row is None:
        return None
    price, change = row["price"], row["change_pct"]
    history = _history(price, change)
    entry = int(price * 0.995)
    stop = int(price * 0.965)
    return {
        "quote": row,
        "history": history,
        "fees": {"buy": 0.00371, "sell": 0.0088},
        "analysis": {
            "data_check": {"status": "sample", "note": "این اطلاعات ساختگی و صرفاً برای نمایش و آزمایش رابط کاربری است؛ به هسته معاملات یا داده زنده متصل نیست.", "sources": []},
            "scores": {"total": 55, "technical": 55, "fundamental": 50, "liquidity": 55, "news": 50, "market": 55},
            "signal": "neutral",
            "plan": {"entry": entry, "stop_loss": stop, "take_profit_1": int(price*1.05), "take_profit_2": int(price*1.08), "risk_reward": 1.7, "exit_idea": "صرفاً نمونه نمایشی؛ مبنای سفارش واقعی نیست."},
            "reasons_not_to_trade": ["داده بازار نمونه است و اعتبار معاملاتی ندارد."],
        },
        "technical": {"trend":"خنثی", "rsi14":49.5, "macd":0.2, "sma20":int(price*.99), "sma50":int(price*.97), "atr14":int(price*.015), "support":int(price*.95), "resistance":int(price*1.05), "volume_ratio":1.0},
        "fundamental": {"pe":7.2,"sector_pe":8.1,"pb":1.4,"dividend_yield_pct":8.5,"eps":int(price*.12),"nav":None,"premium_pct":None},
        "liquidity": {"avg_value_20d":price*100000,"real_buy_power":1.05,"real_money_flow":0,"queue":"نامشخص"},
        "news": [{"title":"خبر نمونه برای آزمایش نمایش صفحه","source":"Demo","reliability":"unverified","published_at":datetime.now(timezone.utc).isoformat()}],
        "codal": [{"title":"اطلاعیه نمونه؛ منبع واقعی کدال نیست","published_at":datetime.now(timezone.utc).isoformat()}],
        "ai": None,
    }
