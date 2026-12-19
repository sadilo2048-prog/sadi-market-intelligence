from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

try:
    from .market import get_instrument, get_instruments
    from .sources import probe_sources
except ImportError:
    from market import get_instrument, get_instruments
    from sources import probe_sources

app = FastAPI(title="Sadi Market Intelligence API", version="0.2.0", description="Demo API. Market values are synthetic; no live exchange connection.")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=False, allow_methods=["*"], allow_headers=["*"])

DATA_MODE = "sample"
INITIAL_CASH = 10_000_000_000  # Rial: one billion Toman
paper = {"cash": INITIAL_CASH, "trades": [], "positions": {}}
watchlist: set[str] = set()
price_alerts: list[dict[str, Any]] = []
alerts: list[dict[str, Any]] = []
reports: list[dict[str, Any]] = []
ai_cache: dict[str, dict[str, str]] = {}

def now_iso(): return datetime.now(timezone.utc).isoformat()

def market_value():
    total = 0
    for symbol, pos in paper["positions"].items():
        inst = get_instrument(symbol)
        if inst: total += int(pos["qty"] * inst["quote"]["price"])
    return total

def account_payload():
    positions = []
    for symbol, pos in paper["positions"].items():
        inst = get_instrument(symbol)
        if not inst: continue
        price = inst["quote"]["price"]
        value = int(pos["qty"] * price)
        cost = int(pos["cost"])
        pnl = value - cost
        positions.append({"symbol": symbol, "qty": pos["qty"], "value": value, "pnl": pnl, "pnl_pct": (pnl / cost * 100) if cost else 0, "weight_pct": 0, "sector": inst["quote"]["sector"]})
    equity = paper["cash"] + sum(p["value"] for p in positions)
    for p in positions: p["weight_pct"] = p["value"] / equity * 100 if equity else 0
    initial = INITIAL_CASH
    pnl = equity - initial
    return {"cash": paper["cash"], "equity": equity, "total_pnl": pnl, "total_pnl_pct": pnl / initial * 100, "trades_count": len(paper["trades"]), "positions": positions, "trades": list(reversed(paper["trades"][-100:])), "data_mode": DATA_MODE}

class WatchInput(BaseModel):
    symbol: str
class OrderInput(BaseModel):
    symbol: str
    side: str
    qty: int = Field(gt=0, le=100000000)
class AlertInput(BaseModel):
    symbol: str
    kind: str
    target: float = Field(gt=0)
class AlertPlanInput(BaseModel):
    symbol: str
    entry: float = Field(gt=0)
    stop_loss: float = Field(gt=0)
    take_profit: float = Field(gt=0)
class RiskInput(BaseModel):
    risk_pct: float = Field(gt=0, le=10)
    entry: float = Field(gt=0)
    stop: float = Field(gt=0)
class BacktestInput(BaseModel):
    symbol: str
    strategy: str
    capital: float = Field(gt=0)
    slippage_pct: float = Field(ge=0, le=10)
class ScenarioInput(BaseModel):
    index_change_pct: float = Field(ge=-100, le=1000)
    fx_change_pct: float = Field(ge=-100, le=1000)

@app.get("/health")
def health(): return {"status":"ok","data_mode":DATA_MODE}

@app.get("/api/sources/status")
def sources_status():
    """Report source reachability from this Render instance, not data validity."""
    return probe_sources()

@app.get("/api/market/overview")
def market_overview():
    rows = get_instruments()
    positive = sum(1 for x in rows if x["change_pct"] > 0)
    negative = sum(1 for x in rows if x["change_pct"] < 0)
    return {"data_mode":DATA_MODE,"index":{"value":2_350_000,"change_pct":0.42},"market_status":"داده نمونه","breadth":{"positive":positive,"negative":negative},"real_money_flow":0,"total_value_traded":sum(x["price"]*100000 for x in rows),"monitor":{"top_gainers":sorted(rows,key=lambda x:x["change_pct"],reverse=True)[:3],"top_losers":sorted(rows,key=lambda x:x["change_pct"])[:3]}}

@app.get("/api/instruments")
def instruments(): return get_instruments()

@app.get("/api/instruments/{symbol}")
def instrument(symbol: str):
    item=get_instrument(symbol)
    if not item: raise HTTPException(404,"نماد پیدا نشد")
    item["ai"] = ai_cache.get(symbol)
    return item

@app.post("/api/instruments/{symbol}/ai")
def instrument_ai(symbol: str):
    item=get_instrument(symbol)
    if not item: raise HTTPException(404,"نماد پیدا نشد")
    ai_cache[symbol]={"content":"این تحلیل صرفاً متن نمونه برای بررسی رابط کاربری است. داده زنده، تحلیل هوشمند واقعی یا توصیه سرمایه‌گذاری ارائه نشده است.","created_at":now_iso()}
    return {"ok":True,"data_mode":DATA_MODE}

@app.get("/api/opportunities")
def opportunities():
    out=[]
    for i,item in enumerate(get_instruments()):
        out.append({"symbol":item["symbol"],"signal":"neutral","score":55-i,"entry":int(item["price"]*.995),"stop_loss":int(item["price"]*.965),"take_profit_1":int(item["price"]*1.05),"reasons_not_to_trade":["داده نمونه است؛ سیگنال قابل استفاده معاملاتی نیست."],"data_mode":DATA_MODE})
    return out

@app.get("/api/watchlist")
def get_watchlist(): return [{"symbol":s} for s in sorted(watchlist)]
@app.post("/api/watchlist")
def add_watchlist(body: WatchInput):
    if not get_instrument(body.symbol): raise HTTPException(404,"نماد پیدا نشد")
    watchlist.add(body.symbol); return {"ok":True}
@app.delete("/api/watchlist/{symbol}")
def remove_watchlist(symbol: str): watchlist.discard(symbol); return {"ok":True}

@app.post("/api/price-alerts")
def create_price_alert(body: AlertInput):
    if not get_instrument(body.symbol): raise HTTPException(404,"نماد پیدا نشد")
    if body.kind not in {"entry","stop_loss","take_profit"}: raise HTTPException(400,"نوع هشدار نامعتبر است")
    item={"id":str(uuid4()),"symbol":body.symbol,"kind":body.kind,"target":body.target,"created_at":now_iso(),"read":False}
    price_alerts.append(item); alerts.append({"id":item["id"],"title":f"هشدار {body.kind} برای {body.symbol}","category":"price","created_at":item["created_at"],"read":False})
    return item

@app.post("/api/price-alerts/bulk")
def create_bulk_price_alerts(body: AlertPlanInput):
    if not get_instrument(body.symbol): raise HTTPException(404,"نماد پیدا نشد")
    if not body.stop_loss < body.entry < body.take_profit:
        raise HTTPException(400,"حد ضرر باید پایین‌تر از ورود و حد سود بالاتر از ورود باشد")
    created=[]
    for kind,target in (("entry",body.entry),("stop_loss",body.stop_loss),("take_profit",body.take_profit)):
        item={"id":str(uuid4()),"symbol":body.symbol,"kind":kind,"target":target,"created_at":now_iso(),"read":False}
        created.append(item)
    price_alerts.extend(created)
    for item in created:
        alerts.append({"id":item["id"],"title":f"هشدار {item['kind']} برای {body.symbol}","category":"price","created_at":item["created_at"],"read":False})
    return {"items":created,"ok":True}

@app.get("/api/alerts")
def get_alerts(): return {"items":list(reversed(alerts)),"unread":sum(1 for a in alerts if not a["read"]),"data_mode":DATA_MODE}
@app.post("/api/alerts/read-all")
def read_all_alerts():
    for a in alerts: a["read"]=True
    return {"ok":True}

@app.get("/api/reports")
def get_reports(): return {"items":list(reversed(reports)),"data_mode":DATA_MODE}
@app.post("/api/reports/generate")
def generate_report():
    item={"id":str(uuid4()),"title":"گزارش نمونه بازار","created_at":now_iso(),"content":"## گزارش نمایشی\n\nاین گزارش از داده‌های ساختگی تولید شده و تحلیل زنده بازار نیست.","opportunities":opportunities()[:5],"data_mode":DATA_MODE}
    reports.append(item); return item
@app.get("/api/reports/{report_id}")
def report_detail(report_id: str):
    item=next((r for r in reports if r["id"]==report_id),None)
    if not item: raise HTTPException(404,"گزارش پیدا نشد")
    return item

@app.get("/api/paper/account")
def paper_account(): return account_payload()
@app.post("/api/paper/reset")
def reset_paper():
    paper["cash"]=INITIAL_CASH; paper["trades"].clear(); paper["positions"].clear()
    return account_payload()
@app.post("/api/paper/orders")
def paper_order(body: OrderInput):
    inst=get_instrument(body.symbol)
    if not inst: raise HTTPException(404,"نماد پیدا نشد")
    if body.side not in {"buy","sell"}: raise HTTPException(400,"جهت معامله نامعتبر است")
    price=int(inst["quote"]["price"]*(1.002 if body.side=="buy" else .998))
    gross=price*body.qty; fee_rate=.00371 if body.side=="buy" else .0088; fee=int(gross*fee_rate)
    pos=paper["positions"].get(body.symbol,{"qty":0,"cost":0})
    if body.side=="buy":
        total=gross+fee
        if total>paper["cash"]: raise HTTPException(400,"موجودی نقد کافی نیست")
        paper["cash"]-=total; pos["qty"]+=body.qty; pos["cost"]+=total; paper["positions"][body.symbol]=pos
    else:
        if body.qty>pos["qty"]: raise HTTPException(400,"تعداد فروش از دارایی بیشتر است")
        proceeds=gross-fee; avg=pos["cost"]/pos["qty"] if pos["qty"] else 0
        pos["qty"]-=body.qty; pos["cost"]=max(0,int(pos["cost"]-avg*body.qty)); paper["cash"]+=proceeds
        if pos["qty"]==0: paper["positions"].pop(body.symbol,None)
    trade={"id":str(uuid4()),"symbol":body.symbol,"side":body.side,"qty":body.qty,"price":price,"fee":fee,"created_at":now_iso()}
    paper["trades"].append(trade)
    return {"trade":trade,"account":account_payload(),"data_mode":DATA_MODE}

@app.post("/api/risk/size")
def risk_size(body: RiskInput):
    if body.entry<=body.stop: raise HTTPException(400,"قیمت ورود باید از حد ضرر بیشتر باشد")
    equity=account_payload()["equity"]; risk_cash=equity*body.risk_pct/100
    per_share=body.entry-body.stop
    per_share_with_fees=per_share + body.entry*.00371 + body.stop*.0088
    risk_limited_qty=max(0,int(risk_cash/per_share_with_fees))
    affordable_qty=max(0,int(paper["cash"]/(body.entry*(1+.00371))))
    qty=min(risk_limited_qty,affordable_qty)
    value=qty*body.entry
    estimated_loss=qty*per_share_with_fees
    return {"qty":qty,"position_value":value,"position_pct":value/equity*100 if equity else 0,"max_loss":estimated_loss,"warnings":["این محاسبه بر پایه موجودی نقد حساب آزمایشی، قیمت دستی و کارمزد تخمینی است؛ اهرم یا اعتبار لحاظ نشده است."]}

@app.post("/api/backtest")
def backtest(body: BacktestInput):
    inst=get_instrument(body.symbol)
    if not inst: raise HTTPException(404,"نماد پیدا نشد")
    if body.strategy not in {"sma_cross","rsi_reversion","breakout"}: raise HTTPException(400,"راهبرد نامعتبر است")
    closes=[float(x["close"]) for x in inst["history"]]
    dates=[x["date"] for x in inst["history"]]
    if len(closes)<25: raise HTTPException(400,"تاریخچه کافی برای بک‌تست وجود ندارد")
    equity=float(body.capital); curve=[equity]; trades=[]; holding=False; entry_price=0.0; fees_paid=0.0
    def sma(end_index, period):
        sample=closes[end_index-period+1:end_index+1]
        return sum(sample)/len(sample) if len(sample)==period else None
    def rsi(end_index, period=14):
        changes=[closes[j]-closes[j-1] for j in range(end_index-period+1,end_index+1)]
        gains=sum(max(x,0) for x in changes)/period
        losses=sum(max(-x,0) for x in changes)/period
        if losses==0: return 100.0
        rs=gains/losses
        return 100-(100/(1+rs))
    for i in range(20,len(closes)):
        price=closes[i]
        if body.strategy=="sma_cross":
            a=sma(i,20); b=sma(i,50)
            want=bool(a is not None and b is not None and a>b)
        elif body.strategy=="rsi_reversion":
            current_rsi=rsi(i)
            want=True if current_rsi<30 else False if current_rsi>55 else holding
        else:
            breakout=max(closes[i-20:i])
            want=True if price>breakout else False if price<sma(i,10) else holding
        daily_return=(price/closes[i-1]-1) if holding else 0.0
        equity*=1+daily_return
        if want and not holding:
            cost_rate=.00371+body.slippage_pct/100
            fee=equity*cost_rate; equity-=fee; fees_paid+=fee
            entry_price=price; holding=True
            trades.append({"side":"buy","price":price,"pnl_pct":0.0,"date":dates[i]})
        elif holding and not want:
            proceeds_rate=.0088+body.slippage_pct/100
            fee=equity*proceeds_rate; equity-=fee; fees_paid+=fee
            pnl=(price/entry_price-1)*100 if entry_price else 0.0
            trades.append({"side":"sell","price":price,"pnl_pct":pnl,"date":dates[i]})
            holding=False; entry_price=0.0
        curve.append(round(equity,2))
    if holding:
        fee=equity*(.0088+body.slippage_pct/100); equity-=fee; fees_paid+=fee
        pnl=(closes[-1]/entry_price-1)*100 if entry_price else 0.0
        trades.append({"side":"sell","price":closes[-1],"pnl_pct":pnl,"date":dates[-1]})
        curve[-1]=round(equity,2)
    ret=(equity/float(body.capital)-1)*100
    peak=curve[0]; maxdd=0.0
    for value in curve:
        peak=max(peak,value); maxdd=max(maxdd,(peak-value)/peak*100 if peak else 0.0)
    completed=[trades[i] for i in range(1,len(trades),2)]
    wins=sum(1 for trade in completed if trade["pnl_pct"]>0)
    return {"equity_curve":curve,"total_return_pct":ret,"buy_hold_return_pct":(closes[-1]/closes[0]-1)*100,"trades_count":len(completed),"win_rate_pct":wins/len(completed)*100 if completed else 0,"max_drawdown_pct":maxdd,"fees_paid":fees_paid,"final_equity":equity,"trades":trades,"data_mode":DATA_MODE}

@app.post("/api/scenario")
def scenario(body: ScenarioInput):
    account=account_payload(); results=[]; impact_total=0
    for p in account["positions"]:
        inst=get_instrument(p["symbol"]); sector=inst["quote"]["sector"] if inst else ""
        beta=1.0 if sector not in {"طلا","اوراق بدهی"} else .35
        fx_sensitivity=.65 if sector in {"فلزات","طلا"} else .15
        change=body.index_change_pct*beta+body.fx_change_pct*fx_sensitivity
        impact=p["value"]*change/100; impact_total+=impact
        results.append({"symbol":p["symbol"],"change_pct":change,"impact":impact})
    equity_after=account["equity"]+impact_total
    return {"equity":account["equity"],"impact":impact_total,"impact_pct":impact_total/account["equity"]*100 if account["equity"] else 0,"equity_after":equity_after,"positions":results,"data_mode":DATA_MODE}
