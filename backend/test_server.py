from pathlib import Path
import sys

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent))
import server

client = TestClient(server.app)


def test_health_and_sample_market_overview_are_not_served_as_live():
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["data_mode"] == "sample"

    overview = client.get("/api/market/overview")
    assert overview.status_code == 503
    assert "داده نمونه" in overview.json()["detail"]


def test_instrument_and_watchlist_flow():
    instruments = client.get("/api/instruments")
    assert instruments.status_code == 200
    symbol = instruments.json()[0]["symbol"]

    detail = client.get(f"/api/instruments/{symbol}")
    assert detail.status_code == 200
    assert detail.json()["analysis"]["data_check"]["status"] == "sample"

    added = client.post("/api/watchlist", json={"symbol": symbol})
    assert added.status_code == 200
    assert any(row["symbol"] == symbol for row in client.get("/api/watchlist").json())

    removed = client.delete(f"/api/watchlist/{symbol}")
    assert removed.status_code == 200



def test_watchlist_accepts_direct_live_symbols_without_demo_fixture():
    symbol = "نمادآزمایشی"
    response = client.post("/api/watchlist", json={"symbol": symbol})
    assert response.status_code == 200
    assert any(row["symbol"] == symbol for row in client.get("/api/watchlist").json())
    assert client.delete(f"/api/watchlist/{symbol}").status_code == 200


def test_paper_trade_and_reset():
    client.post("/api/paper/reset")
    symbol = client.get("/api/instruments").json()[0]["symbol"]
    order = client.post("/api/paper/orders", json={"symbol": symbol, "side": "buy", "qty": 1})
    assert order.status_code == 200
    assert order.json()["trade"]["side"] == "buy"
    assert client.post("/api/paper/reset").status_code == 200


def test_bulk_alerts_are_created_together():
    symbol = client.get("/api/instruments").json()[0]["symbol"]
    response = client.post(
        "/api/price-alerts/bulk",
        json={"symbol": symbol, "entry": 100, "stop_loss": 90, "take_profit": 120},
    )
    assert response.status_code == 200
    assert {item["kind"] for item in response.json()["items"]} == {
        "entry", "stop_loss", "take_profit"
    }
    invalid = client.post(
        "/api/price-alerts/bulk",
        json={"symbol": symbol, "entry": 100, "stop_loss": 110, "take_profit": 120},
    )
    assert invalid.status_code == 400


def test_sample_report_generation_is_disabled_and_alerts_still_work():
    generated = client.post("/api/reports/generate")
    assert generated.status_code == 503
    assert "منابع واقعی" in generated.json()["detail"]

    assert client.post("/api/alerts/read-all").status_code == 200
    assert client.get("/api/alerts").status_code == 200


def test_backtest_and_risk_validation():
    symbol = client.get("/api/instruments").json()[0]["symbol"]
    result = client.post(
        "/api/backtest",
        json={"symbol": symbol, "strategy": "rsi_reversion", "capital": 1_000_000, "slippage_pct": 0.2},
    )
    assert result.status_code == 200
    assert result.json()["data_mode"] == "sample"
    assert result.json()["final_equity"] > 0

    sizing = client.post(
        "/api/risk/size",
        json={"risk_pct": 1, "entry": 100, "stop": 95},
    )
    assert sizing.status_code == 200
    assert sizing.json()["position_value"] <= client.get("/api/paper/account").json()["cash"]



def test_source_status_reports_connectivity_without_claiming_live_data(monkeypatch):
    expected = {
        "data_mode": "sample",
        "warning": "اتصال شبکه به‌تنهایی اعتبار داده را ثابت نمی‌کند.",
        "sources": [{"source": "TSETMC", "ok": False, "http_status": 403}],
    }
    monkeypatch.setattr(server, "probe_sources", lambda: expected)
    response = client.get("/api/sources/status")
    assert response.status_code == 200
    assert response.json() == expected
