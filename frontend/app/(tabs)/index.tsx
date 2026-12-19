import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { getPhoneMarketOverview } from "@/src/phone-market";
import { fmt, pct, TYPE_LABEL } from "@/src/format";
import { colors, spacing } from "@/src/theme";
import { Badge, Btn, Card, Change, Header, KV, Loading, Money, Row, SectionTitle, Txt } from "@/src/ui";

export default function Dashboard(){
 const router=useRouter();
 const q=useQuery<any>({queryKey:["market-overview"],queryFn:()=>getPhoneMarketOverview(),refetchInterval:60000});
 if(q.isLoading)return <View style={s.root}><Header title="سادی مارکت اینتلیجنس" subtitle="مرکز هوشمندی بازار سرمایه"/><Loading label="در حال دریافت اطلاعات بازار..."/></View>;
 const d=q.data??{}, monitor=d.monitor??{};
 const hasLiveIndex=Number(d.index?.value??d.tedpix??0)>0;
 const isLive=d.data_mode==="phone_live_market";
 const isPartial=d.data_mode==="phone_live_market_partial";
 const movers=(rows:any[])=> (rows??[]).map((x:any)=><Pressable key={x.symbol} onPress={()=>router.push(`/instrument/${encodeURIComponent(x.symbol)}`)}><Card><Row style={{justifyContent:"space-between"}}><View style={{flex:1}}><Txt weight="bold">{x.symbol}</Txt><Txt style={{fontSize:10,color:colors.muted}}>{x.name} · {TYPE_LABEL[x.type]??"نماد بازار"}</Txt></View><View style={{alignItems:"flex-end"}}><Change value={Number(x.change_pct??0)}/><Money rial={Number(x.price??0)} size={12}/></View></Row></Card></Pressable>);
 return <View style={s.root}><Header title="سادی مارکت اینتلیجنس" subtitle="مرکز هوشمندی بازار سرمایه"/><ScrollView contentContainerStyle={{padding:spacing.lg,paddingBottom:spacing.xl}}>
 <Card><Row style={{justifyContent:"space-between"}}><Txt weight="bold">وضعیت اتصال بازار</Txt><Badge label={q.isError?"اتصال برقرار نیست":isLive?"TSETMC · اینترنت گوشی":isPartial?"TSETMC · دریافت جزئی":"داده زنده تأیید نشده"} tone={isLive||isPartial?"success":"warning"}/></Row><Txt style={{fontSize:11,color:colors.muted,marginTop:spacing.xs,lineHeight:20}}>{q.isError?(q.error instanceof Error?q.error.message:"دریافت اطلاعات زنده ناموفق بود."):isLive?`دریافت مستقیم از TSETMC · ${d.map_count??0} نماد`:isPartial?"شاخص دریافت شده اما نقشه نمادها در دسترس نیست.":"فقط اطلاعاتی نمایش داده می‌شود که منبع آن تأیید شده باشد."}<Txt></Txt></Txt><Btn label="تلاش دوباره" variant="ghost" onPress={()=>q.refetch()}/></Card>
 <SectionTitle>نمای کلی بازار</SectionTitle>
 <Card><Txt style={{color:colors.muted}}>شاخص کل</Txt><Txt weight="bold" style={{fontSize:25}}>{hasLiveIndex?fmt(d.index?.value??d.tedpix):"—"}</Txt>{hasLiveIndex?<Change value={Number(d.index?.change_pct??d.change_pct??0)}/>:<Txt style={{fontSize:11,color:colors.warning}}>در انتظار دریافت داده معتبر</Txt>}</Card>
 <Row><Card style={{flex:1}}><Txt style={{color:colors.muted}}>ارزش معاملات</Txt>{d.total_value_traded==null?<Txt>—</Txt>:<Money rial={Number(d.total_value_traded)} size={14}/>}</Card><Card style={{flex:1}}><Txt style={{color:colors.muted}}>جریان پول حقیقی</Txt>{d.real_money_flow==null?<Txt>—</Txt>:<Money rial={Number(d.real_money_flow)} size={14}/>}</Card></Row>
 <Card><KV k="وضعیت بازار" v={d.market_status??"نامشخص"}/><KV k="نمادهای مثبت" v={d.map_count>0?fmt(d.breadth?.positive??0):"—"}/><KV k="نمادهای منفی" v={d.map_count>0?fmt(d.breadth?.negative??0):"—"}/><KV k="تغییرات شاخص" v={hasLiveIndex?pct(Number(d.index?.change_pct??0)):"—"}/></Card>
 <SectionTitle>دسترسی سریع</SectionTitle>
 <Row><Btn style={{flex:1}} label="مشاهده بازار" icon="trending-up-outline" onPress={()=>router.push("/(tabs)/markets")}/><Btn style={{flex:1}} label="پرتفوی آزمایشی" icon="briefcase-outline" variant="ghost" onPress={()=>router.push("/(tabs)/portfolio")}/></Row>
 <Btn label="گزارش‌ها و هشدارها" icon="document-text-outline" variant="ghost" onPress={()=>router.push("/(tabs)/reports")}/>
 <SectionTitle>بیشترین رشد</SectionTitle>{movers(monitor.top_gainers)}{(!monitor.top_gainers||monitor.top_gainers.length===0)?<Card><Txt style={{color:colors.muted,fontSize:12}}>پس از دریافت نقشه معتبر بازار، نمادهای برتر اینجا نمایش داده می‌شوند.</Txt></Card>:null}
 <SectionTitle>بیشترین افت</SectionTitle>{movers(monitor.top_losers)}{(!monitor.top_losers||monitor.top_losers.length===0)?<Card><Txt style={{color:colors.muted,fontSize:12}}>در حال حاضر داده تأییدشده‌ای برای رتبه‌بندی وجود ندارد.</Txt></Card>:null}
 </ScrollView></View>
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
