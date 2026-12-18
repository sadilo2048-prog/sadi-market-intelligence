import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { api } from "@/src/api";
import { fmt, jalali, SIGNAL_LABEL, TYPE_LABEL } from "@/src/format";
import { Field, Sheet } from "@/src/sheet";
import { colors, spacing } from "@/src/theme";
import { useToast } from "@/src/toast";
import { Badge, Btn, Card, Change, DataBadge, ErrorState, Header, KV, LineChart, Loading, Markdown, Money, Row, SampleNotice, SectionTitle, Txt } from "@/src/ui";

export default function Instrument(){
 const {symbol:raw}=useLocalSearchParams<{symbol:string}>(); const symbol=decodeURIComponent(raw??"");
 const qc=useQueryClient(),router=useRouter(),toast=useToast(); const [tradeOpen,setTradeOpen]=useState(false),[qty,setQty]=useState(""),[side,setSide]=useState<"buy"|"sell">("buy");
 const q=useQuery({queryKey:["inst",symbol],queryFn:()=>api<any>(`/instruments/${encodeURIComponent(symbol)}`)});
 const trade=useMutation({mutationFn:()=>api("/paper/orders",{method:"POST",body:{symbol,side,qty:Number(qty)}}),onSuccess:()=>{setTradeOpen(false);setQty("");qc.invalidateQueries({queryKey:["paper"]});toast("معامله آزمایشی ثبت شد (شبیه‌سازی)");},onError:(e:any)=>toast(e.message,"error")});
 if(q.isLoading)return <View style={s.root}><Header title={symbol} back/><Loading/></View>;
 if(q.isError)return <View style={s.root}><Header title={symbol} back/><ErrorState onRetry={q.refetch}/></View>;
 const d=q.data??{},quote=d.quote??{},a=d.analysis??{},plan=a.plan??{};
 return <View style={s.root}><Header title={symbol} subtitle={quote.name??TYPE_LABEL[quote.type]??""} back right={<Btn label="بک‌تست" variant="ghost" onPress={()=>router.push(`/backtest?symbol=${encodeURIComponent(symbol)}`)}/>}/>
 <ScrollView contentContainerStyle={{padding:spacing.lg}}>
 <SampleNotice/><Row style={{justifyContent:"space-between"}}><Money rial={Number(quote.price??0)} size={25}/><View><Change value={Number(quote.change_pct??0)}/><DataBadge status={a.data_check?.status??"unknown"}/></View></Row>
 <Card><LineChart data={(d.history??[]).map((x:any)=>Number(x.close))}/></Card>
 <SectionTitle>امتیاز و سیگنال</SectionTitle><Card><Row style={{justifyContent:"space-between"}}><Txt weight="bold">{fmt(a.scores?.total??0)} از ۱۰۰</Txt><Badge label={SIGNAL_LABEL[a.signal]??"نامشخص"} tone={a.signal==="buy_watch"?"success":a.signal==="avoid"?"error":"muted"}/></Row><Txt style={{color:colors.muted,fontSize:12}}>{a.data_check?.note??"وضعیت اعتبار داده در دسترس نیست."}</Txt></Card>
 <SectionTitle>برنامه ورود و خروج</SectionTitle><Card><KV k="ورود" v={<Money rial={Number(plan.entry??0)} size={12}/>}/><KV k="حد ضرر" v={<Money rial={Number(plan.stop_loss??0)} size={12}/>}/><KV k="حد سود اول" v={<Money rial={Number(plan.take_profit_1??0)} size={12}/>}/><KV k="نسبت بازده به ریسک" v={fmt(plan.risk_reward??0,2)}/></Card>
 <SectionTitle>جزئیات تحلیل</SectionTitle><Card><KV k="روند" v={a.technical?.trend??"—"}/><KV k="RSI" v={fmt(a.technical?.rsi14??0,1)}/><KV k="P/E" v={fmt(d.fundamental?.pe??0,2)}/><KV k="قدرت خریدار" v={fmt(d.liquidity?.real_buy_power??0,2)}/></Card>
 <SectionTitle>تحلیل هوشمند</SectionTitle><Card>{d.ai?.content?<Markdown text={d.ai.content}/>:<Txt style={{color:colors.muted}}>هنوز تحلیل هوشمندی برای این نماد ثبت نشده است.</Txt>}</Card>
 <Btn label="معامله آزمایشی" icon="flask-outline" onPress={()=>setTradeOpen(true)}/>
 </ScrollView>
 <Sheet visible={tradeOpen} onClose={()=>setTradeOpen(false)} title={`معامله آزمایشی ${symbol}`} testID="paper-trade-sheet">
 <Row><Btn label="خرید" variant={side==="buy"?"primary":"ghost"} onPress={()=>setSide("buy")}/><Btn label="فروش" variant={side==="sell"?"primary":"ghost"} onPress={()=>setSide("sell")}/></Row>
 <Field testID="paper-qty-input" label="تعداد" value={qty} onChange={setQty}/><Txt style={{color:colors.muted,fontSize:11}}>این سفارش شبیه‌سازی است و به کارگزاری ارسال نمی‌شود.</Txt>
 <Btn label="ثبت معامله آزمایشی" loading={trade.isPending} disabled={!qty||Number(qty)<=0} onPress={()=>trade.mutate()}/>
 </Sheet>
 </View>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
