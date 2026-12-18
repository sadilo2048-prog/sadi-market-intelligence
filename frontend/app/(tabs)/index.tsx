import { useQuery } from "@tanstack/react-query";
import { ScrollView, StyleSheet, View } from "react-native";
import { api } from "@/src/api";
import { fmt, pct } from "@/src/format";
import { colors, spacing } from "@/src/theme";
import { Card, Change, ErrorState, Header, KV, Loading, Money, Row, SampleNotice, SectionTitle, Txt } from "@/src/ui";

export default function Dashboard(){
 const q=useQuery({queryKey:["market-overview"],queryFn:()=>api<any>("/market/overview"),refetchInterval:60000});
 if(q.isLoading)return <View style={s.root}><Header title="سادی مارکت اینتلیجنس"/><Loading label="در حال دریافت اطلاعات بازار..."/></View>;
 if(q.isError)return <View style={s.root}><Header title="سادی مارکت اینتلیجنس"/><ErrorState onRetry={q.refetch}/></View>;
 const d=q.data||{};
 return <View style={s.root}><Header title="سادی مارکت اینتلیجنس" subtitle="مرکز هوشمندی بازار سرمایه"/><ScrollView contentContainerStyle={{padding:spacing.lg}}>
 <SampleNotice/>
 <Card><Txt style={{color:colors.muted}}>شاخص کل</Txt><Txt weight="bold" style={{fontSize:25}}>{fmt(d.index?.value??d.tedpix??0)}</Txt><Change value={Number(d.index?.change_pct??d.change_pct??0)}/></Card>
 <Row><Card style={{flex:1}}><Txt style={{color:colors.muted}}>ارزش معاملات</Txt><Money rial={Number(d.total_value_traded??0)} size={14}/></Card><Card style={{flex:1}}><Txt style={{color:colors.muted}}>جریان پول حقیقی</Txt><Money rial={Number(d.real_money_flow??0)} size={14}/></Card></Row>
 <SectionTitle>وضعیت بازار</SectionTitle><Card><KV k="وضعیت" v={d.market_status??"نامشخص"}/><KV k="نمادهای مثبت" v={fmt(d.breadth?.positive??0)}/><KV k="نمادهای منفی" v={fmt(d.breadth?.negative??0)}/></Card>
 <Txt style={{color:colors.muted,fontSize:11}}>تغییرات شاخص: {pct(Number(d.index?.change_pct??0))}</Txt>
 </ScrollView></View>
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
