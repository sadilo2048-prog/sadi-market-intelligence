import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getPhoneInstrumentData, getPhoneMarketInstruments } from "@/src/phone-market";
import { fmt, jalali } from "@/src/format";
import { Field } from "@/src/sheet";
import { colors, spacing } from "@/src/theme";
import { useToast } from "@/src/toast";
import { Btn, Card, Chips, Header, KV, LineChart, Money, Row, SectionTitle, Txt } from "@/src/ui";

const STRATS = [{ key: "sma_cross", label: "تقاطع میانگین ۲۰/۵۰" }, { key: "rsi_reversion", label: "بازگشت RSI" }, { key: "breakout", label: "شکست سقف ۲۰ روزه" }];
const BUY_FEE = 0.00371;
const SELL_FEE = 0.0088;

function mean(values: number[]) { return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0; }
function sma(values: number[], end: number, period: number) { return mean(values.slice(end - period + 1, end + 1)); }
function rsi(values: number[], end: number, period = 14) {
  const changes = values.slice(end - period, end + 1).slice(1).map((value, index, list) => value - values[end - period + index]);
  const gains = mean(changes.map((value) => Math.max(value, 0)));
  const losses = mean(changes.map((value) => Math.max(-value, 0)));
  return losses === 0 ? 100 : 100 - 100 / (1 + gains / losses);
}

async function runRealBacktest(symbol: string, strategy: string, capitalToman: number, slippagePct: number) {
  const snapshot = await getPhoneInstrumentData(symbol);
  const history = snapshot.history;
  if (history.length < 60) throw new Error(`برای بک‌تست معتبر حداقل ۶۰ روز تاریخچه لازم است؛ اکنون ${history.length} رکورد دریافت شده است.`);
  const closes = history.map((row: any) => Number(row.close));
  if (closes.some((price: number) => !Number.isFinite(price) || price <= 0)) throw new Error("تاریخچه قیمت شامل مقدار نامعتبر است.");
  const initialCapital = capitalToman * 10;
  if (!Number.isFinite(initialCapital) || initialCapital <= 0) throw new Error("سرمایه اولیه معتبر نیست.");

  let cash = initialCapital, qty = 0, costBasis = 0, feesPaid = 0;
  const equityCurve: number[] = [];
  const trades: any[] = [];
  let completedPnls: number[] = [];
  let peak = initialCapital, maxDrawdown = 0;
  const slip = slippagePct / 100;
  for (let i = 50; i < closes.length; i++) {
    const price = closes[i];
    let buySignal = false, sellSignal = false;
    if (strategy === "sma_cross") {
      const prevShort = sma(closes, i - 1, 20), prevLong = sma(closes, i - 1, 50);
      const short = sma(closes, i, 20), long = sma(closes, i, 50);
      buySignal = prevShort <= prevLong && short > long;
      sellSignal = prevShort >= prevLong && short < long;
    } else if (strategy === "rsi_reversion") {
      const value = rsi(closes, i);
      buySignal = value < 30;
      sellSignal = value > 55;
    } else if (strategy === "breakout") {
      const priorHigh = Math.max(...closes.slice(i - 20, i));
      buySignal = price > priorHigh;
      sellSignal = price < sma(closes, i, 10);
    }

    if (buySignal && qty === 0 && cash > 0) {
      const execution = price * (1 + slip);
      qty = cash / (execution * (1 + BUY_FEE));
      const fee = qty * execution * BUY_FEE;
      costBasis = qty * execution + fee;
      cash = 0;
      feesPaid += fee;
      trades.push({ side: "buy", price: execution, pnl_pct: 0, date: history[i].date });
    } else if (sellSignal && qty > 0) {
      const execution = price * (1 - slip);
      const gross = qty * execution;
      const fee = gross * SELL_FEE;
      const proceeds = gross - fee;
      feesPaid += fee;
      const pnlPct = costBasis > 0 ? (proceeds / costBasis - 1) * 100 : 0;
      completedPnls.push(pnlPct);
      trades.push({ side: "sell", price: execution, pnl_pct: pnlPct, date: history[i].date });
      cash = proceeds;
      qty = 0;
      costBasis = 0;
    }

    const equity = qty > 0 ? qty * price : cash;
    equityCurve.push(equity);
    peak = Math.max(peak, equity);
    if (peak > 0) maxDrawdown = Math.max(maxDrawdown, (peak - equity) / peak * 100);
  }

  if (qty > 0) {
    const lastPrice = closes[closes.length - 1] * (1 - slip);
    const gross = qty * lastPrice;
    const fee = gross * SELL_FEE;
    const proceeds = gross - fee;
    feesPaid += fee;
    const pnlPct = costBasis > 0 ? (proceeds / costBasis - 1) * 100 : 0;
    completedPnls.push(pnlPct);
    trades.push({ side: "sell", price: lastPrice, pnl_pct: pnlPct, date: history[history.length - 1].date });
    cash = proceeds;
    qty = 0;
    equityCurve[equityCurve.length - 1] = cash;
  }

  const firstExecution = closes[0] * (1 + slip);
  const buyHoldQty = initialCapital / (firstExecution * (1 + BUY_FEE));
  const lastExecution = closes[closes.length - 1] * (1 - slip);
  const buyHoldFinal = buyHoldQty * lastExecution * (1 - SELL_FEE);
  const finalEquity = cash;
  const totalReturnPct = (finalEquity / initialCapital - 1) * 100;
  return {
    equity_curve: equityCurve.map((value) => Math.round(value)),
    total_return_pct: totalReturnPct,
    buy_hold_return_pct: (buyHoldFinal / initialCapital - 1) * 100,
    trades_count: completedPnls.length,
    win_rate_pct: completedPnls.length ? completedPnls.filter((value) => value > 0).length / completedPnls.length * 100 : 0,
    max_drawdown_pct: maxDrawdown,
    fees_paid: feesPaid,
    final_equity: finalEquity,
    trades,
    history_count: history.length,
    first_date: history[0]?.date,
    last_date: history[history.length - 1]?.date,
    source: "TSETMC · اینترنت گوشی",
  };
}

export default function Backtest() {
  const params = useLocalSearchParams<{ symbol?: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const list = useQuery({ queryKey: ["instruments"], queryFn: () => getPhoneMarketInstruments(), staleTime: 30000 });
  const [symbol, setSymbol] = useState(params.symbol ? decodeURIComponent(params.symbol) : "فولاد");
  const [strategy, setStrategy] = useState("sma_cross");
  const [capital, setCapital] = useState("100000000");
  const [slip, setSlip] = useState("0.2");
  const run = useMutation({
    mutationFn: () => runRealBacktest(symbol, strategy, Number(capital), Number(slip)),
    onError: (e: any) => toast(e.message, "error"),
  });
  const r: any = run.data;
  return (
    <View style={styles.root}>
      <Header title="بک‌تست" subtitle="تاریخچه واقعی TSETMC · محاسبه روی گوشی" back />
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}>
        <Card style={{ margin: spacing.lg, marginBottom: 0 }}>
          <Txt weight="bold">منبع داده و محدودیت</Txt>
          <Txt style={{ color: colors.muted, fontSize: 11, marginTop: spacing.xs, lineHeight: 20 }}>تاریخچه مستقیماً از TSETMC و اینترنت گوشی دریافت می‌شود. در صورت نبود حداقل ۶۰ رکورد، نتیجه ساخته نمی‌شود. کارمزد خرید ۰٫۳۷۱٪ و فروش ۰٫۸۸٪ به‌صورت فرض محاسباتی لحاظ شده‌اند.</Txt>
          <Txt style={{ color: colors.warning, fontSize: 11, marginTop: spacing.xs }}>این محاسبه ابزار پژوهشی است و تضمینی برای عملکرد آینده نیست.</Txt>
        </Card>
        <Txt style={styles.label}>نماد</Txt>
        <Chips items={(list.data ?? []).slice(0, 60).map((i: any) => ({ key: i.symbol, label: i.symbol }))} value={symbol} onChange={setSymbol} testPrefix="backtest-symbol" />
        {list.isError ? <Txt style={{ color: colors.warning, paddingHorizontal: spacing.lg, fontSize: 11 }}>فهرست نمادها از TSETMC دریافت نشد؛ اتصال اینترنت گوشی را بررسی کنید.</Txt> : null}
        <Txt style={styles.label}>راهبرد</Txt>
        <Chips items={STRATS} value={strategy} onChange={setStrategy} testPrefix="backtest-strategy" />
        <View style={{ padding: spacing.lg }}>
          <Row style={{ gap: spacing.md }}>
            <View style={{ flex: 1 }}><Field testID="backtest-capital-input" label="سرمایه (تومان)" value={capital} onChange={setCapital} /></View>
            <View style={{ flex: 1 }}><Field testID="backtest-slippage-input" label="لغزش قیمت (٪)" value={slip} onChange={setSlip} /></View>
          </Row>
          <Btn testID="run-backtest-button" label="دریافت تاریخچه و اجرای بک‌تست" icon="play" loading={run.isPending} disabled={!capital || Number(capital) <= 0 || !symbol} onPress={() => run.mutate()} />
          {r && <View testID="backtest-result">
            <SectionTitle>نتیجه بر اساس تاریخچه واقعی</SectionTitle>
            <Txt style={{ color: colors.muted, fontSize: 11, marginBottom: spacing.sm }}>{r.source} · {fmt(r.history_count)} رکورد · {jalali(r.first_date)} تا {jalali(r.last_date)}</Txt>
            <Card style={{ padding: spacing.sm }}><LineChart data={r.equity_curve} height={140} /></Card>
            <Card>
              <KV k="بازده راهبرد" v={<Txt weight="bold" style={{ color: r.total_return_pct >= 0 ? colors.successText : colors.errorText, textAlign: "left" }}>{fmt(r.total_return_pct, 2)}٪</Txt>} testID="backtest-return" />
              <KV k="بازده خرید و نگهداری" v={`${fmt(r.buy_hold_return_pct, 2)}٪`} />
              <KV k="تعداد معاملات بسته‌شده" v={fmt(r.trades_count)} />
              <KV k="نرخ برد" v={`${fmt(r.win_rate_pct, 1)}٪`} />
              <KV k="بیشترین افت سرمایه" v={`${fmt(r.max_drawdown_pct, 2)}٪`} />
              <KV k="کل کارمزد پرداختی" v={<Money rial={r.fees_paid} size={13} align="left" />} testID="backtest-fees" />
              <KV k="سرمایه نهایی" v={<Money rial={r.final_equity} size={13} align="left" />} />
            </Card>
            <SectionTitle>آخرین معاملات</SectionTitle>
            {r.trades.slice(-10).reverse().map((t: any, i: number) => (
              <Row key={i} style={styles.trade}>
                <Txt weight="bold" style={{ color: t.side === "buy" ? colors.successText : colors.errorText }}>{t.side === "buy" ? "خرید" : "فروش"}</Txt>
                <Txt style={{ flex: 1 }}>{fmt(t.price / 10)} ت {t.pnl_pct !== undefined ? `· ${fmt(t.pnl_pct, 2)}٪` : ""}</Txt>
                <Txt style={{ color: colors.muted, fontSize: 11 }}>{jalali(t.date)}</Txt>
              </Row>
            ))}
          </View>}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  label: { color: colors.onSurfaceTertiary, fontSize: 12, paddingHorizontal: spacing.lg, marginTop: spacing.md },
  trade: { gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider },
});
