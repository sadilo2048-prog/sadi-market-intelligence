import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { api } from "@/src/api";
import { getPhoneInstrumentData } from "@/src/phone-market";
import { addToWatchlist, getWatchlist, removeFromWatchlist } from "@/src/watchlist";
import { fmt, jalali, SIGNAL_LABEL, TYPE_LABEL } from "@/src/format";
import { Field, Sheet } from "@/src/sheet";
import { colors, spacing } from "@/src/theme";
import { useToast } from "@/src/toast";
import { Badge, Btn, Card, Change, Chips, DataBadge, ErrorState, Header, KV, LineChart, Loading, Markdown, Money, Row, SampleNotice, SectionTitle, Txt } from "@/src/ui";

const TABS=[{key:"tech",label:"تکنیکال"},{key:"fund",label:"بنیادی"},{key:"liq",label:"نقدشوندگی"},{key:"news",label:"اخبار"},{key:"codal",label:"کدال"}];
const FUND_LABELS:Record<string,string>={pe:"P/E",sector_pe:"P/E صنعت",pb:"P/B",dividend_yield_pct:"بازده سود نقدی ٪",eps:"EPS (ریال)",nav:"NAV (ریال)",premium_pct:"حباب نسبت به NAV ٪",face:"ارزش اسمی (ریال)",maturity_days:"روز تا سررسید",ytm_pct:"بازده تا سررسید ٪",underlying:"دارایی پایه",strike:"قیمت اعمال",delta:"دلتا",implied_vol_pct:"نوسان ضمنی ٪"};
export default function Instrument(){
 const {symbol:raw}=useLocalSearchParams<{symbol:string}>(); const symbol=decodeURIComponent(raw??"");
 const qc=useQueryClient(),router=useRouter(),toast=useToast();
 const [tab,setTab]=useState("tech"),[tradeOpen,setTradeOpen]=useState(false),[orderOpen,setOrderOpen]=useState(false),[side,setSide]=useState<"buy"|"sell">("buy"),[qty,setQty]=useState("");
 const q=useQuery<any>({queryKey:["inst",symbol],queryFn:async()=>{
  const live=await getPhoneInstrumentData(symbol);
  return {
   quote:live.quote,history:live.history,fees:{buy:0.00371,sell:0.0088},live_only:true,
   analysis:{
    data_check:live.data_check,
    scores:null,signal:"neutral",plan:{},reasons_not_to_trade:["برای این نماد هنوز داده بنیادی کامل و کنترل‌های لازم برای سیگنال معاملاتی وجود ندارد."]
   },
   technical:live.technical,fundamental:{},liquidity:{},news:live.news,codal:live.codal,ai:null
  };
 }});
 const watch=useQuery({queryKey:["watchlist"],queryFn:()=>getWatchlist()});
 const isWatched=(watch.data??[]).some((w:any)=>w.symbol===symbol);
 const ai=useMutation({mutationFn:()=>api(`/instruments/${encodeURIComponent(symbol)}/ai`,{method:"POST"}),onSuccess:()=>qc.invalidateQueries({queryKey:["inst",symbol]}),onError:(e:any)=>toast(e.message,"error")});
 const toggleWatch=useMutation({mutationFn:()=>isWatched?removeFromWatchlist(symbol):addToWatchlist(symbol),onSuccess:()=>{qc.invalidateQueries({queryKey:["watchlist"]});toast(isWatched?"از دیدبان حذف شد":"به دیدبان اضافه شد");},onError:(e:any)=>toast(e.message,"error")});
 const alerts=useMutation({mutationFn:()=>{const plan=q.data?.analysis?.plan??{};return api("/price-alerts/bulk",{method:"POST",body:{symbol,entry:plan.entry,stop_loss:plan.stop_loss,take_profit:plan.take_profit_1}})},onSuccess:()=>{qc.invalidateQueries({queryKey:["alerts"]});toast("سه هشدار ورود، حد ضرر و حد سود ثبت شد");},onError:(e:any)=>toast(e.message,"error")});
 const trade=useMutation({mutationFn:()=>api("/paper/orders",{method:"POST",body:{symbol,side,qty:Number(qty)}}),onSuccess:()=>{setTradeOpen(false);setQty("");qc.invalidateQueries({queryKey:["paper"]});toast("معامله آزمایشی ثبت شد؛ سفارش واقعی ارسال نشد.");},onError:(e:any)=>toast(e.message,"error")});
 if(q.isLoading)return <View style={s.root}><Header title={symbol} back/><Loading/></View>;
 if(q.isError)return <View style={s.root}><Header title={symbol} back/><ErrorState onRetry={q.refetch}/></View>;
 const d=q.data??{},quote=d.quote??{},an=d.analysis??{},plan=an.plan??{};
 const value=(Number(qty)||0)*Number(quote.price??0);
 const fee=value*Number(d.fees?.[side]??0);
 return <View style={s.root}>
 <Header title={symbol} subtitle={`${quote.name??""} · ${TYPE_LABEL[quote.type]??""}`} back right={<Pressable onPress={()=>toggleWatch.mutate()}><Txt style={{color:colors.brand,fontSize:18}}>{isWatched?"★":"☆"}</Txt></Pressable>}/>
 <ScrollView contentContainerStyle={{padding:spacing.lg,paddingBottom:spacing.xl}}>
 {!d.live_only?<SampleNotice/>:null}
 <Row style={{justifyContent:"space-between",alignItems:"flex-start"}}><View><Money rial={Number(quote.price??0)} size={25}/>{quote.data_mode==="phone_live_quote"?<><Txt style={{fontSize:10,color:colors.successText}}>قیمت مستقیم TSETMC · اینترنت گوشی</Txt><Txt style={{fontSize:10,color:colors.muted}}>دریافت: {quote.received_at?jalali(quote.received_at,true):"—"} · تاریخ داده منبع: {quote.source_date?jalali(quote.source_date):"نامشخص"}</Txt></>:null}</View><View style={{alignItems:"flex-start",gap:spacing.xs}}>{quote.change_pct==null?<Txt style={{color:colors.muted}}>—</Txt>:<Change value={Number(quote.change_pct)}/>}<DataBadge status={an.data_check?.status??"sample"}/></View></Row>
 {d.history?.length>0?<Card><Txt weight="bold">تاریخچه قیمت روزانه · TSETMC</Txt><LineChart data={(d.history??[]).map((h:any)=>Number(h.close))}/><Txt style={{fontSize:10,color:colors.muted}}>{d.history?.length?`${fmt(d.history.length)} رکورد · آخرین تاریخ ${jalali(d.history[d.history.length-1].date)}`:"تاریخچه موجود نیست"}</Txt></Card>:null}
 <Card><Txt weight="bold">اعتبارسنجی داده</Txt><Txt style={{fontSize:12,color:colors.muted,marginVertical:spacing.sm}}>{an.data_check?.note??"وضعیت داده نامشخص است."}</Txt>{(an.data_check?.sources??[]).map((x:any,i:number)=><KV key={i} k={x.name??"منبع"} v={x.price?fmt(x.price/10)+" تومان":"—"}/>)}</Card>
 {d.live_only ? (
 <>
 <Card><Txt weight="bold">نمایش محدود · داده مستقیم TSETMC</Txt><Txt style={{fontSize:12,color:colors.muted,marginTop:spacing.sm}}>قیمت و تغییر روز این نماد از اینترنت گوشی دریافت شده‌اند. امتیاز، سیگنال و پیشنهاد ورود یا خروج تا زمان تکمیل داده‌های معتبر غیرفعال می‌مانند.</Txt></Card>
 <SectionTitle>جزئیات نماد</SectionTitle><Chips items={TABS} value={tab} onChange={setTab} testPrefix="analysis-tab"/><Details d={d} tab={tab}/>
 </>
 ) : (
 <>
 <SectionTitle>امتیاز و سیگنال</SectionTitle><Card><Row style={{justifyContent:"space-between"}}><Txt weight="bold" style={{fontSize:22,color:colors.brand}}>{fmt(an.scores?.total??0)} از ۱۰۰</Txt><Badge label={SIGNAL_LABEL[an.signal]??"نامشخص"} tone={an.signal==="buy_watch"?"success":an.signal==="avoid"?"error":"muted"}/></Row>{Object.entries({technical:"تکنیکال",fundamental:"بنیادی",liquidity:"نقدشوندگی",news:"اخبار",market:"بازار"}).map(([k,l])=><KV key={k} k={l} v={fmt(an.scores?.[k]??0)}/>)}</Card>
 <SectionTitle>ایده ورود و خروج</SectionTitle><Card><KV k="ورود" v={<Money rial={Number(plan.entry??0)} size={12}/>}/><KV k="حد ضرر" v={<Money rial={Number(plan.stop_loss??0)} size={12}/>}/><KV k="حد سود اول" v={<Money rial={Number(plan.take_profit_1??0)} size={12}/>}/><KV k="حد سود دوم" v={<Money rial={Number(plan.take_profit_2??0)} size={12}/>}/><KV k="بازده به ریسک" v={fmt(plan.risk_reward??0,2)}/><Txt style={{fontSize:12,color:colors.muted,marginVertical:spacing.sm}}>{plan.exit_idea??"—"}</Txt><Btn label="ساخت هشدارهای ورود، حد ضرر و حد سود" icon="notifications-outline" variant="ghost" loading={alerts.isPending} onPress={()=>alerts.mutate()}/></Card>
 <Card><Txt weight="bold" style={{color:colors.warning}}>دلایل عدم معامله</Txt>{(an.reasons_not_to_trade??[]).length===0?<Txt style={{color:colors.muted}}>دلیلی ثبت نشده است.</Txt>:(an.reasons_not_to_trade??[]).map((x:string,i:number)=><Txt key={i} style={{fontSize:12,color:colors.onSurfaceTertiary}}>• {x}</Txt>)}</Card>
 <Row style={{gap:spacing.sm}}><Btn style={{flex:1}} label="معامله آزمایشی" icon="flask-outline" onPress={()=>setTradeOpen(true)}/><Btn style={{flex:1}} label="سفارش دستی" icon="clipboard-outline" variant="ghost" onPress={()=>setOrderOpen(true)}/></Row>
 <Btn style={{marginTop:spacing.sm}} label="بک‌تست این نماد" variant="ghost" icon="time-outline" onPress={()=>router.push(`/backtest?symbol=${encodeURIComponent(symbol)}`)}/>
 <SectionTitle>جزئیات تحلیل</SectionTitle><Chips items={TABS} value={tab} onChange={setTab} testPrefix="analysis-tab"/><Details d={d} tab={tab}/>
 <SectionTitle>تحلیل هوشمند سادی · نسخه نمایشی</SectionTitle><Card>{d.ai?<><Txt style={{color:colors.muted,fontSize:11,marginBottom:spacing.sm}}>تهیه‌شده در {jalali(d.ai.created_at,true)}</Txt><Markdown text={d.ai.content}/></>:<Txt style={{color:colors.muted}}>این متن نمونه است؛ اتصال مدل هوش مصنوعی هنوز فعال نشده است.</Txt>}<Btn style={{marginTop:spacing.md}} label={d.ai?"بازسازی متن نمونه":"نمایش متن نمونه"} icon="sparkles" loading={ai.isPending} onPress={()=>ai.mutate()}/></Card>
 </>
 )}
 </ScrollView>
 <Sheet visible={tradeOpen} onClose={()=>setTradeOpen(false)} title={`معامله آزمایشی ${symbol}`} testID="paper-trade-sheet">
 <Row><Btn label="خرید" variant={side==="buy"?"primary":"ghost"} onPress={()=>setSide("buy")}/><Btn label="فروش" variant={side==="sell"?"primary":"ghost"} onPress={()=>setSide("sell")}/></Row>
 <Field testID="paper-qty-input" label="تعداد" value={qty} onChange={setQty} hint={`قیمت فعلی ${fmt(Number(quote.price??0)/10)} تومان`}/>
 <KV k="ارزش تقریبی" v={<Money rial={value} size={12}/>}/><KV k="کارمزد تخمینی" v={<Money rial={fee} size={12}/>}/>
 <Txt style={{fontSize:11,color:colors.muted,marginVertical:spacing.sm}}>این معامله فقط شبیه‌سازی است و هیچ سفارشی به کارگزاری ارسال نمی‌شود.</Txt>
 <Btn label="ثبت معامله آزمایشی" loading={trade.isPending} disabled={!qty||Number(qty)<=0} onPress={()=>trade.mutate()}/>
 </Sheet>
 <Sheet visible={orderOpen} onClose={()=>setOrderOpen(false)} title="چک‌لیست سفارش دستی" testID="manual-order-sheet">
 <Txt style={{color:colors.warning,marginBottom:spacing.md}}>سادی هرگز سفارش واقعی ثبت نمی‌کند. سفارش را شخصاً در سامانه کارگزاری بررسی و ثبت کنید.</Txt>
 <KV k="نماد" v={symbol}/><KV k="ورود پیشنهادی" v={<Money rial={Number(plan.entry??0)} size={12}/>}/><KV k="حد ضرر" v={<Money rial={Number(plan.stop_loss??0)} size={12}/>}/><KV k="حد سود" v={<Money rial={Number(plan.take_profit_1??0)} size={12}/>}/>
 {[quote.data_mode==="phone_live_quote"?"قیمت جاری از TSETMC دریافت شده؛ پیش از سفارش، قیمت و وضعیت نماد را در کارگزاری هم بررسی کنید.":"قیمت نمایش‌داده‌شده نمونه است؛ قیمت و شرایط واقعی را مستقیماً در سامانه کارگزاری بررسی کنید.","حجم را با محاسبه‌گر ریسک تعیین کنید.","دلایل عدم معامله را مرور کنید.","در صورت تصمیم، سفارش محدود را دستی ثبت کنید."].map((x,i)=><Txt key={i} style={{marginTop:spacing.sm,fontSize:12}}>✓ {x}</Txt>)}
 <Btn style={{marginTop:spacing.lg}} label="متوجه شدم" onPress={()=>setOrderOpen(false)}/>
 </Sheet>
 </View>;
}
function Details({d,tab}:{d:any;tab:string}){
 if(tab==="tech" && d.live_only){
  const t=d.technical??{};
  return <Card>
   <KV k="روند بر پایه میانگین‌ها" v={t.trend??"—"}/>
   <KV k="RSI (14)" v={t.rsi14==null?"—":fmt(t.rsi14,1)}/>
   <KV k="MACD (12,26)" v={t.macd==null?"—":fmt(t.macd,2)}/>
   <KV k="میانگین ۲۰ روزه" v={t.sma20==null?"—":fmt(t.sma20/10)}/>
   <KV k="میانگین ۵۰ روزه" v={t.sma50==null?"—":fmt(t.sma50/10)}/>
   <KV k="ATR (14)" v={t.atr14==null?"—":fmt(t.atr14/10)}/>
   <KV k="حمایت / مقاومت ۲۰ روزه" v={t.support==null||t.resistance==null?"—":`${fmt(t.support/10)} / ${fmt(t.resistance/10)} تومان`}/>
   <KV k="حجم نسبت به میانگین ۲۰ روزه" v={t.volume_ratio==null?"—":fmt(t.volume_ratio,2)}/>
   <Txt style={{color:colors.muted,fontSize:11,marginTop:spacing.sm}}>شاخص‌ها فقط از تاریخچه روزانه دریافتی TSETMC محاسبه شده‌اند؛ این مقادیر به‌تنهایی سیگنال خرید یا فروش نیستند.</Txt>
  </Card>;
 }
 if(d.live_only && (tab==="fund" || tab==="liq"))return <Card><Txt weight="bold">{TABS.find(x=>x.key===tab)?.label} · داده در دسترس نیست</Txt><Txt style={{color:colors.muted,fontSize:12,marginTop:spacing.sm,lineHeight:21}}>برای جلوگیری از نمایش اعداد ساختگی، این بخش تا دریافت صورت‌های مالی و داده‌های معتبر نقدشوندگی خالی نگه داشته شده است.</Txt></Card>;
 if(tab==="tech"){const t=d.technical??{};return <Card><KV k="روند" v={t.trend??"—"}/><KV k="RSI(14)" v={fmt(t.rsi14??0,1)}/><KV k="MACD" v={fmt(t.macd??0,1)}/><KV k="میانگین ۲۰ روزه" v={fmt((t.sma20??0)/10)}/><KV k="میانگین ۵۰ روزه" v={fmt((t.sma50??0)/10)}/><KV k="ATR(14)" v={fmt((t.atr14??0)/10)}/><KV k="حمایت / مقاومت" v={`${fmt((t.support??0)/10)} / ${fmt((t.resistance??0)/10)} تومان`}/><KV k="نسبت حجم به میانگین" v={fmt(t.volume_ratio??0,2)}/></Card>;}
 if(tab==="fund")return <Card>{Object.entries(d.fundamental??{}).filter(([k])=>k!=="score").map(([k,v]:any)=><KV key={k} k={FUND_LABELS[k]??k} v={v===null?"—":typeof v==="number"?fmt(v,Number.isInteger(v)?0:2):String(v)}/>)}</Card>;
 if(tab==="liq"){const l=d.liquidity??{};return <Card><KV k="میانگین ارزش معاملات ۲۰ روزه" v={<Money rial={Number(l.avg_value_20d??0)} size={12}/>}/><KV k="قدرت خریدار حقیقی" v={fmt(l.real_buy_power??0,2)}/><KV k="جریان پول حقیقی" v={<Money rial={Number(l.real_money_flow??0)} size={12}/>}/><KV k="وضعیت صف" v={l.queue??"—"}/></Card>;}
 const items=tab==="news"?(d.news??[]):(d.codal??[]);
 return <View>{items.length===0?<Card><Txt style={{color:colors.muted}}>موردی برای نمایش وجود ندارد.</Txt></Card>:items.map((n:any,i:number)=><Card key={i}><Txt weight="medium">{n.title}</Txt><Row style={{marginTop:spacing.xs,flexWrap:"wrap"}}><Badge label={tab==="news"?(n.source??"خبر")+" · "+(n.reliability??"نامشخص"):"اطلاعیه کدال"} tone={n.reliability==="unverified"?"warning":"brand"}/><Txt style={{fontSize:10,color:colors.muted}}>{n.published_at?jalali(n.published_at,true):""}</Txt></Row>{tab==="codal"?<Row style={{marginTop:spacing.xs,flexWrap:"wrap"}}>{n.has_html?<Badge label="HTML" tone="success"/>:null}{n.has_excel?<Badge label="Excel" tone="success"/>:null}{n.has_pdf?<Badge label="PDF" tone="success"/>:null}{n.tracing_no?<Txt style={{fontSize:10,color:colors.muted}}>شناسه پیگیری: {n.tracing_no}</Txt>:null}</Row>:null}</Card>)}</View>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
