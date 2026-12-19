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
 if(q.isLoading)return <View style={s.root}><Header title="سادی مارکت اینتلیجنس"/><Loading label="در حال دریافت اطلاعات بازار..."/></View>;
 if(q.isError)return <View style={s.root}><Header title="سادی مارکت اینتلیجنس"/><Card><Txt weight="bold">داده زنده بازار در دسترس نیست</Txt><Txt style={{color:colors.muted,fontSize:12,marginVertical:spacing.sm}}>برای جلوگیری از نمایش اطلاعات ساختگی، داشبورد در زمان قطع اتصال به داده نمونه برنمی‌گردد.</Txt><Btn label="تلاش دوباره" onPress={()=>q.refetch()} variant="ghost"/></Card></View>;
 const d=q.data||{}, monitor=d.monitor??{};
 const isLive=d.data_mode==="phone_live_market";
 const isPartial=d.data_mode==="phone_live_market_partial";
 const movers=(rows:any[])=> (rows??[]).map((x:any)=><Pressable key={x.symbol} onPress={()=>router.push(`/instrument/${encodeURIComponent(x.symbol)}`)}><Card><Row style={{justifyContent:"space-between"}}><View style={{flex:1}}><Txt weight="bold">{x.symbol}</Txt><Txt style={{fontSize:10,color:colors.muted}}>{x.name} · {TYPE_LABEL[x.type]??"نماد بازار"}</Txt></View><View style={{alignItems:"flex-end"}}><Change value={Number(x.change_pct??0)}/><Money rial={Number(x.price??0)} size={12}/></View></Row></Card></Pressable>);
 return <View style={s.root}><Header title="سادی مارکت اینتلیجنس" subtitle="مرکز هوشمندی بازار سرمایه"/><ScrollView contentContainerStyle={{padding:spacing.lg,paddingBottom:spacing.xl}}>
 <Card><Txt style={{fontSize:11,color:colors.warning}}>این صفحه فعلاً فقط شاخص و نقشه‌ای را نشان می‌دهد که مستقیماً از TSETMC دریافت و اعتبارسنجی شده‌اند؛ گزارش تحلیلی، جریان پول و سایر شاخص‌های تکمیلی هنوز فعال نیستند.</Txt></Card><Card><Row style={{justifyContent:"space-between"}}><Txt>مسیر دریافت داده بازار</Txt><Badge label={isLive?"TSETMC · اینترنت گوشی":isPartial?"TSETMC · شاخص مستقیم":"داده نمونه · اتصال گوشی ناموفق"} tone={isLive?"success":"warning"}/></Row><Txt style={{fontSize:10,color:colors.muted,marginTop:spacing.xs}}>{isLive?`دریافت مستقیم از TSETMC · ${d.map_count??0} نماد در نقشه بازار`:isPartial?"شاخص کل دریافت شده، اما نقشه نمادها در دسترس نیست؛ فهرست رشد و افت نمایش داده نمی‌شود.":(d.phone_source_error??"داده بازار از سرور نمونه دریافت شده است.")}</Txt></Card>
 <Card><Txt style={{color:colors.muted}}>شاخص کل</Txt><Txt weight="bold" style={{fontSize:25}}>{fmt(d.index?.value??d.tedpix??0)}</Txt><Change value={Number(d.index?.change_pct??d.change_pct??0)}/></Card>
 <Row><Card style={{flex:1}}><Txt style={{color:colors.muted}}>ارزش معاملات</Txt>{d.total_value_traded==null?<Txt>—</Txt>:<Money rial={Number(d.total_value_traded)} size={14}/>}</Card><Card style={{flex:1}}><Txt style={{color:colors.muted}}>جریان پول حقیقی</Txt>{d.real_money_flow==null?<Txt>—</Txt>:<Money rial={Number(d.real_money_flow)} size={14}/>}</Card></Row>
 <SectionTitle>وضعیت بازار</SectionTitle><Card><KV k="وضعیت" v={d.market_status??"نامشخص"}/><KV k="نمادهای مثبت" v={d.map_count>0?fmt(d.breadth?.positive??0):"—"}/><KV k="نمادهای منفی" v={d.map_count>0?fmt(d.breadth?.negative??0):"—"}/></Card>
 <Txt style={{color:colors.muted,fontSize:11}}>تغییرات شاخص: {pct(Number(d.index?.change_pct??0))}</Txt>
 <SectionTitle>بیشترین رشد</SectionTitle>{movers(monitor.top_gainers)}
 <SectionTitle>بیشترین افت</SectionTitle>{movers(monitor.top_losers)}
 </ScrollView></View>
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
