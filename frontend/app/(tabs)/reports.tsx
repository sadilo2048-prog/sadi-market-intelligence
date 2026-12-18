import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { api } from "@/src/api";
import { fmt, jalali, SIGNAL_LABEL } from "@/src/format";
import { colors, spacing } from "@/src/theme";
import { useToast } from "@/src/toast";
import { Badge, Btn, Card, Empty, ErrorState, Header, KV, Loading, Money, Row, SampleNotice, SectionTitle, Txt } from "@/src/ui";

export function OpportunityCard({o}:{o:any}){return <Card><Row style={{justifyContent:"space-between"}}><Txt weight="bold">{o.rank??"—"}. {o.symbol}</Txt><Badge label={SIGNAL_LABEL[o.signal]??o.signal??"نامشخص"} tone={o.signal==="buy_watch"?"success":o.signal==="avoid"?"error":"muted"}/></Row><KV k="امتیاز" v={fmt(o.score??0)}/><KV k="ورود" v={<Money rial={Number(o.entry??0)} size={12}/>} /><KV k="حد ضرر" v={<Money rial={Number(o.stop_loss??0)} size={12}/>} /><KV k="حد سود اول" v={<Money rial={Number(o.take_profit_1??0)} size={12}/>} />{(o.reasons_not_to_trade??[]).map((x:string,i:number)=><Txt key={i} style={{fontSize:11,color:colors.warning}}>• {x}</Txt>)}</Card>}

export default function Reports(){
 const router=useRouter(), qc=useQueryClient(), toast=useToast(); const [tab,setTab]=useState("opportunities");
 const opp=useQuery({queryKey:["opportunities"],queryFn:()=>api<any[]>("/opportunities")});
 const reports=useQuery({queryKey:["reports"],queryFn:()=>api<any>("/reports")});
 const alerts=useQuery({queryKey:["alerts"],queryFn:()=>api<any>("/alerts")});
 const generate=useMutation({mutationFn:()=>api("/reports/generate",{method:"POST"}),onSuccess:()=>qc.invalidateQueries({queryKey:["reports"]}),onError:(e:any)=>toast(e.message,"error")});
 const read=useMutation({mutationFn:()=>api("/alerts/read-all",{method:"POST"}),onSuccess:()=>qc.invalidateQueries({queryKey:["alerts"]}),onError:(e:any)=>toast(e.message,"error")});
 const data=tab==="opportunities"?opp.data:tab==="daily"?reports.data:alerts.data;
 return <View style={s.root}><Header title="گزارش‌ها" subtitle="فرصت‌ها، گزارش روزانه و هشدارها"/><ScrollView contentContainerStyle={{padding:spacing.lg}}>
 <SampleNotice/><Row style={{flexWrap:"wrap"}}>{[["opportunities","فرصت‌ها"],["daily","گزارش روزانه"],["alerts","هشدارها"]].map(([k,l])=><Btn key={k} label={l} variant={tab===k?"primary":"ghost"} onPress={()=>setTab(k)}/>)}</Row>
 {tab==="opportunities"?(opp.isLoading?<Loading/>:opp.isError?<ErrorState onRetry={opp.refetch}/>:((opp.data??[]).length?opp.data!.map((o:any,i:number)=><OpportunityCard key={o.symbol} o={{...o,rank:o.rank??i+1}}/>):<Empty text="فرصتی برای نمایش وجود ندارد"/>)):
 tab==="daily"?(reports.isLoading?<Loading/>:reports.isError?<ErrorState onRetry={reports.refetch}/>:<><Btn label="تولید گزارش جدید" icon="sparkles" loading={generate.isPending} onPress={()=>generate.mutate()}/>{(reports.data?.items??reports.data??[]).map((r:any)=><PressReport key={r.id} r={r} onPress={()=>router.push(`/report/${r.id}`)}/>)}</>):
 (alerts.isLoading?<Loading/>:alerts.isError?<ErrorState onRetry={alerts.refetch}/>:<><Btn label="خواندن همه هشدارها" variant="ghost" loading={read.isPending} onPress={()=>read.mutate()}/>{(alerts.data?.items??[]).map((a:any,i:number)=><Card key={a.id??i}><Txt weight="bold">{a.title??a.message??"هشدار"}</Txt><Txt style={{color:colors.muted,fontSize:11}}>{a.created_at?jalali(a.created_at,true):""}</Txt></Card>)}</>)}
 </ScrollView></View>;
}
function PressReport({r,onPress}:{r:any;onPress:()=>void}){return <Card><Txt weight="bold">{r.title??"گزارش روزانه"}</Txt><Txt style={{color:colors.muted,fontSize:11}}>{r.created_at?jalali(r.created_at,true):""}</Txt><Btn label="مشاهده گزارش" variant="ghost" onPress={onPress}/></Card>}
const s=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
