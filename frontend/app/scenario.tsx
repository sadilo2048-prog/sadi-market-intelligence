import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api } from "@/src/api";
import { fmt } from "@/src/format";
import { Field } from "@/src/sheet";
import { colors, spacing } from "@/src/theme";
import { useToast } from "@/src/toast";
import { Btn, Card, Change, Empty, Header, KV, Money, Row, SectionTitle, Txt } from "@/src/ui";

const PRESETS = [
  { label: "اصلاح ۱۰٪ بازار", idx: "-10", fx: "0" },
  { label: "رشد ۸٪ بازار", idx: "8", fx: "0" },
  { label: "جهش ۲۰٪ دلار", idx: "5", fx: "20" },
  { label: "سقوط ۲۰٪", idx: "-20", fx: "-5" },
];
export default function Scenario() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [idx, setIdx] = useState("-10");
  const [fx, setFx] = useState("0");
  const run = useMutation({
    mutationFn: (b: { i: string; f: string }) => api("/scenario", { method: "POST", body: { index_change_pct: +b.i, fx_change_pct: +b.f } }),
    onError: (e: any) => toast(e.message, "error"),
  });
  const r: any = run.data;
  return (
    <View style={styles.root}>
      <Header title="تحلیل سناریو" subtitle="اثر تغییر شاخص و نرخ ارز بر پرتفوی آزمایشی" back />
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl }}>
        <Row style={{ flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.md }}>
          {PRESETS.map((p, i) => <Btn key={p.label} testID={`scenario-preset-${i}`} variant="ghost" label={p.label} style={{ minHeight: 40 }} onPress={() => { setIdx(p.idx); setFx(p.fx); run.mutate({ i: p.idx, f: p.fx }); }} />)}
        </Row>
        <Row style={{ gap: spacing.md }}>
          <View style={{ flex: 1 }}><Field testID="scenario-index-input" label="تغییر شاخص کل (٪)" value={idx} onChange={setIdx} /></View>
          <View style={{ flex: 1 }}><Field testID="scenario-fx-input" label="تغییر نرخ دلار (٪)" value={fx} onChange={setFx} /></View>
        </Row>
        <Btn testID="run-scenario-button" label="اجرای سناریو" icon="git-branch-outline" loading={run.isPending} onPress={() => run.mutate({ i: idx, f: fx })} />
        {r && <View testID="scenario-result">
          <SectionTitle>نتیجه</SectionTitle>
          {r.positions.length === 0 ? <Empty icon="briefcase-outline" text="پرتفوی آزمایشی خالی است؛ ابتدا چند معامله آزمایشی ثبت کنید." /> : <>
            <Card>
              <KV k="ارزش فعلی" v={<Money rial={r.equity} size={13} align="left" />} />
              <KV k="اثر سناریو" v={<Money rial={r.impact} size={13} align="left" />} testID="scenario-impact" />
              <KV k="درصد اثر" v={<Change value={r.impact_pct} />} />
              <KV k="ارزش پس از سناریو" v={<Money rial={r.equity_after} size={13} align="left" />} />
            </Card>
            {r.positions.map((p: any) => <Row key={p.symbol} style={styles.row}><Txt weight="bold" style={{ flex: 1 }}>{p.symbol}</Txt><Change value={p.change_pct} /><Txt style={{ marginRight: spacing.md }}>{fmt(p.impact / 10)} ت</Txt></Row>)}
          </>}
          <Txt style={{ color: colors.muted, fontSize: 11, marginTop: spacing.md }}>این برآورد با ضرایب فرضی حساسیت بخش‌ها ساخته شده و بتای تاریخی یا پیش‌بینی واقعی نیست.</Txt>
        </View>}
      </KeyboardAwareScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  row: { gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.divider },
});
