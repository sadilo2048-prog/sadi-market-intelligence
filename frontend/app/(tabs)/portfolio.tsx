import Ionicons from "@react-native-vector-icons/ionicons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api } from "@/src/api";
import { fmt, jalali } from "@/src/format";
import { usesNativeTabs } from "@/src/navigation";
import { Field, Sheet } from "@/src/sheet";
import { colors, spacing } from "@/src/theme";
import { useToast } from "@/src/toast";
import { Btn, Card, Change, Empty, ErrorState, Header, KV, Loading, Money, Row, SectionTitle, Txt } from "@/src/ui";

export default function Portfolio() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const acc = useQuery({ queryKey: ["paper"], queryFn: () => api("/paper/account"), refetchInterval: 60000 });
  const [risk, setRisk] = useState("1");
  const [entry, setEntry] = useState("");
  const [stop, setStop] = useState("");
  const [sizing, setSizing] = useState<any>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const size = useMutation({
    mutationFn: () => api("/risk/size", { method: "POST", body: { risk_pct: +risk, entry: +entry * 10, stop: +stop * 10 } }),
    onSuccess: setSizing, onError: (e: any) => toast(e.message, "error"),
  });
  const reset = useMutation({
    mutationFn: () => api("/paper/reset", { method: "POST" }),
    onSuccess: () => { setConfirmReset(false); qc.invalidateQueries({ queryKey: ["paper"] }); toast("حساب آزمایشی بازنشانی شد"); },
  });
  const a: any = acc.data;
  const realMoneyReady = a && a.trades_count >= 10;

  return (
    <View style={styles.root}>
      <Header title="پرتفوی" subtitle="معاملات آزمایشی، ریسک و اندازه موقعیت" />
      {!a ? (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: (usesNativeTabs ? insets.bottom : 0) + spacing.xl }}
          refreshControl={<RefreshControl tintColor={colors.brand} refreshing={acc.isRefetching} onRefresh={() => { void acc.refetch(); }} />}>
          <Card testID="portfolio-unavailable-state">
            <Txt weight="bold">پرتفوی آزمایشی</Txt>
            <Txt style={{ color: colors.warning, marginTop: spacing.sm }}>اتصال به حساب آزمایشی برقرار نیست</Txt>
            <Txt style={{ color: colors.onSurfaceTertiary, fontSize: 12, marginTop: spacing.xs, lineHeight: 21 }}>
              {acc.isLoading ? "در حال بررسی سرویس حساب آزمایشی..." : "اطلاعات حساب فعلاً دریافت نشد. برای جلوگیری از نمایش موجودی ساختگی، عدد یا دارایی جایگزین نشان داده نمی‌شود."}
            </Txt>
            <Btn label="تلاش دوباره" icon="refresh-outline" variant="ghost" loading={acc.isFetching} onPress={() => acc.refetch()} />
          </Card>
          <SectionTitle>ابزارهای پرتفوی</SectionTitle>
          <Row style={{ gap: spacing.md }}>
            <Btn style={{ flex: 1 }} variant="ghost" icon="git-branch-outline" label="تحلیل سناریو" onPress={() => router.push("/scenario")} />
            <Btn style={{ flex: 1 }} variant="ghost" icon="time-outline" label="بک‌تست" onPress={() => router.push("/backtest")} />
          </Row>
          <Card>
            <Txt weight="bold">محاسبه اندازه موقعیت</Txt>
            <Txt style={{ color: colors.muted, fontSize: 12, marginTop: spacing.xs, lineHeight: 20 }}>برای محاسبه، سرویس پرتفوی آزمایشی باید در دسترس باشد. این ابزار هیچ سفارش واقعی ثبت نمی‌کند.</Txt>
          </Card>
          <Btn label="بازگشت به بازار" icon="trending-up-outline" onPress={() => router.push("/(tabs)/markets")} />
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: (usesNativeTabs ? insets.bottom : 0) + spacing.xl }}
          refreshControl={<RefreshControl tintColor={colors.brand} refreshing={acc.isRefetching} onRefresh={() => { void acc.refetch(); }} />}>
          <Card testID="portfolio-hero" style={{ borderColor: colors.glassBorder }}>
            <Row style={{ justifyContent: "space-between" }}>
              <Txt style={{ color: colors.muted, fontSize: 12 }}>ارزش کل حساب آزمایشی</Txt>
              <Change value={a.total_pnl_pct} />
            </Row>
            <Money rial={a.equity} size={26} testID="portfolio-equity" />
            <Row style={{ gap: spacing.lg, marginTop: spacing.md }}>
              <View style={{ flex: 1 }}><Txt style={styles.label}>نقد</Txt><Money rial={a.cash} size={14} /></View>
              <View style={{ flex: 1 }}><Txt style={styles.label}>سود/زیان کل</Txt><Money rial={a.total_pnl} size={14} testID="portfolio-pnl" /></View>
            </Row>
          </Card>
          <Card testID="paper-data-disclaimer">
            <Txt weight="bold" style={{ color: colors.warning }}>محیط شبیه‌سازی — نه پرتفوی واقعی</Txt>
            <Txt style={{ color: colors.onSurfaceTertiary, fontSize: 11, marginTop: spacing.xs, lineHeight: 20 }}>
              موجودی اولیه، قیمت‌های این حساب و ارزش‌گذاری دارایی‌ها نمونه و آزمایشی‌اند و به قیمت زنده یا حساب کارگزاری متصل نیستند. هیچ سفارش واقعی ارسال نمی‌شود.
            </Txt>
          </Card>
          <Card testID="real-money-gate">
            <Row style={{ gap: spacing.sm }}>
              <Ionicons name={realMoneyReady ? "shield-checkmark" : "school-outline"} size={18} color={colors.brand} />
              <Txt weight="bold">{realMoneyReady ? "۱۰ معامله آزمایشی تکمیل شد" : "ابتدا معامله آزمایشی"}</Txt>
            </Row>
            <Txt style={{ color: colors.onSurfaceTertiary, fontSize: 12, marginTop: spacing.xs, lineHeight: 20 }}>
              {realMoneyReady ? "۱۰ معامله آزمایشی فقط یک معیار تمرینی است و به‌معنی آمادگی یا توصیه برای معامله واقعی نیست. سادی هیچ سفارش واقعی ارسال نمی‌کند." : `پیش از استفاده با پول واقعی، دست‌کم ۱۰ معامله آزمایشی انجام دهید. انجام‌شده: ${fmt(a.trades_count)} از ۱۰`}
            </Txt>
          </Card>
          <SectionTitle>دارایی‌ها</SectionTitle>
          {a.positions.length === 0 ? (
            <Empty icon="briefcase-outline" text="پرتفوی شما خالی است. از صفحه هر نماد یک معامله آزمایشی ثبت کنید.">
              <Btn testID="start-paper-trading-button" label="مشاهده فرصت‌ها" icon="sparkles" onPress={() => router.push("/(tabs)/reports" as any)} />
            </Empty>
          ) : a.positions.map((p: any) => (
            <Pressable key={p.symbol} testID={`position-${p.symbol}`} onPress={() => router.push(`/instrument/${encodeURIComponent(p.symbol)}`)}>
              <Card>
                <Row style={{ justifyContent: "space-between" }}>
                  <Txt weight="bold">{p.symbol} · {fmt(p.qty)} سهم</Txt><Change value={p.pnl_pct} />
                </Row>
                <Row style={{ justifyContent: "space-between", marginTop: spacing.sm }}>
                  <Money rial={p.value} size={14} />
                  <Txt style={{ color: colors.muted, fontSize: 12 }}>وزن {fmt(p.weight_pct, 1)}٪ · {p.sector}</Txt>
                </Row>
              </Card>
            </Pressable>
          ))}
          <Row style={{ gap: spacing.md, marginTop: spacing.sm }}>
            <Btn testID="open-scenario-button" style={{ flex: 1 }} variant="ghost" icon="git-branch-outline" label="تحلیل سناریو" onPress={() => router.push("/scenario")} />
            <Btn testID="open-backtest-button" style={{ flex: 1 }} variant="ghost" icon="time-outline" label="بک‌تست" onPress={() => router.push("/backtest")} />
          </Row>
          <SectionTitle>محاسبه اندازه موقعیت</SectionTitle>
          <Card testID="position-sizing-card">
            <Field testID="sizing-risk-input" label="ریسک هر معامله (٪ سرمایه)" value={risk} onChange={setRisk} />
            <Row style={{ gap: spacing.md }}>
              <View style={{ flex: 1 }}><Field testID="sizing-entry-input" label="قیمت ورود (تومان)" value={entry} onChange={setEntry} /></View>
              <View style={{ flex: 1 }}><Field testID="sizing-stop-input" label="حد ضرر (تومان)" value={stop} onChange={setStop} /></View>
            </Row>
            <Btn testID="sizing-calculate-button" label="محاسبه" icon="calculator-outline" loading={size.isPending} disabled={!entry || !stop || !risk} onPress={() => size.mutate()} />
            {sizing && <View testID="sizing-result" style={{ marginTop: spacing.md }}>
              <KV k="تعداد پیشنهادی" v={`${fmt(sizing.qty)} سهم`} testID="sizing-qty" />
              <KV k="ارزش موقعیت" v={<Money rial={sizing.position_value} size={13} align="left" />} />
              <KV k="سهم از سرمایه" v={`${fmt(sizing.position_pct, 1)}٪`} />
              <KV k="حداکثر زیان (با کارمزد)" v={<Money rial={sizing.max_loss} size={13} align="left" />} />
              {sizing.warnings.map((w: string) => <Txt key={w} style={{ color: colors.warning, fontSize: 12, marginTop: spacing.xs }}>⚠ {w}</Txt>)}
            </View>}
          </Card>
          <SectionTitle>تاریخچه معاملات آزمایشی</SectionTitle>
          {a.trades.length === 0 ? <Txt style={{ color: colors.muted }}>معامله‌ای ثبت نشده است.</Txt> : a.trades.slice(0, 15).map((t: any) => (
            <Row key={t.id} style={styles.trade}>
              <Txt weight="bold" style={{ color: t.side === "buy" ? colors.successText : colors.errorText }}>{t.side === "buy" ? "خرید" : "فروش"}</Txt>
              <Txt style={{ flex: 1 }}>{t.symbol} · {fmt(t.qty)} × {fmt(t.price / 10)} ت</Txt>
              <Txt style={{ color: colors.muted, fontSize: 11 }}>{jalali(t.created_at)}</Txt>
            </Row>
          ))}
          <Btn testID="paper-reset-button" style={{ marginTop: spacing.lg }} variant="ghost" icon="refresh" label="بازنشانی حساب آزمایشی" onPress={() => setConfirmReset(true)} />
        </ScrollView>
      )}
      <Sheet visible={confirmReset} onClose={() => setConfirmReset(false)} title="بازنشانی حساب آزمایشی؟" testID="reset-sheet">
        <Txt style={{ color: colors.onSurfaceTertiary, marginBottom: spacing.lg }}>همه معاملات آزمایشی حذف و موجودی به ۱ میلیارد تومان برمی‌گردد.</Txt>
        <Btn testID="paper-reset-confirm-button" label="بله، بازنشانی کن" loading={reset.isPending} onPress={() => reset.mutate()} />
      </Sheet>
    </View>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  label: { color: colors.muted, fontSize: 11 },
  trade: { gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider },
});
