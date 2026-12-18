import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api } from "@/src/api";
import { fmt, jalali } from "@/src/format";
import { Field } from "@/src/sheet";
import { colors, spacing } from "@/src/theme";
import { useToast } from "@/src/toast";
import { Btn, Card, Chips, Header, KV, LineChart, Money, Row, SectionTitle, Txt } from "@/src/ui";

const STRATS = [{ key: "sma_cross", label: "تقاطع میانگین ۲۰/۵۰" }, { key: "rsi_reversion", label: "بازگشت RSI" }, { key: "breakout", label: "شکست سقف ۲۰ روزه" }];

export default function Backtest() {
  const params = useLocalSearchParams<{ symbol?: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const list = useQuery({ queryKey: ["instruments"], queryFn: () => api<any[]>("/instruments") });
  const [symbol, setSymbol] = useState(params.symbol ? decodeURIComponent(params.symbol) : "فولاد");
  const [strategy, setStrategy] = useState("sma_cross");
  const [capital, setCapital] = useState("100000000");
  const [slip, setSlip] = useState("0.2");
  const run = useMutation({
    mutationFn: () => api("/backtest", { method: "POST", body: { symbol, strategy, capital: +capital * 10, slippage_pct: +slip } }),
    onError: (e: any) => toast(e.message, "error"),
  });
  const r: any = run.data;
  return (
    <View style={styles.root}>
      <Header title="بک‌تست" subtitle="با احتساب کارمزد و لغزش قیمت" back />
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}>
        <Txt style={styles.label}>نماد</Txt>
        <Chips items={(list.data ?? []).map((i) => ({ key: i.symbol, label: i.symbol }))} value={symbol} onChange={setSymbol} testPrefix="backtest-symbol" />
        <Txt style={styles.label}>راهبرد</Txt>
        <Chips items={STRATS} value={strategy} onChange={setStrategy} testPrefix="backtest-strategy" />
        <View style={{ padding: spacing.lg }}>
          <Row style={{ gap: spacing.md }}>
            <View style={{ flex: 1 }}><Field testID="backtest-capital-input" label="سرمایه (تومان)" value={capital} onChange={setCapital} /></View>
            <View style={{ flex: 1 }}><Field testID="backtest-slippage-input" label="لغزش قیمت (٪)" value={slip} onChange={setSlip} /></View>
          </Row>
          <Txt style={{ color: colors.muted, fontSize: 11, marginBottom: spacing.md }}>در این نسخه نمونه، کارمزد فرضی خرید ۰٫۳۷۱٪ و فروش ۰٫۸۸٪ به‌همراه لغزش قیمت محاسبه می‌شود؛ نرخ‌ها هنوز برای هر نوع دارایی جداگانه تنظیم نشده‌اند.</Txt>
          <Btn testID="run-backtest-button" label="اجرای بک‌تست" icon="play" loading={run.isPending} disabled={!capital} onPress={() => run.mutate()} />
          {r && <View testID="backtest-result">
            <SectionTitle>نتیجه</SectionTitle>
            <Card style={{ padding: spacing.sm }}><LineChart data={r.equity_curve} height={140} /></Card>
            <Card>
              <KV k="بازده راهبرد" v={<Txt weight="bold" style={{ color: r.total_return_pct >= 0 ? colors.successText : colors.errorText, textAlign: "left" }}>{fmt(r.total_return_pct, 2)}٪</Txt>} testID="backtest-return" />
              <KV k="بازده خرید و نگهداری" v={`${fmt(r.buy_hold_return_pct, 2)}٪`} />
              <KV k="تعداد معاملات" v={fmt(r.trades_count)} />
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
            <Txt style={{ color: colors.muted, fontSize: 11, marginTop: spacing.md }}>عملکرد گذشته روی داده نمونه تضمینی برای آینده نیست.</Txt>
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
