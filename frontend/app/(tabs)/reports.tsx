import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { api } from "@/src/api";
import { fmt, jalali, SIGNAL_LABEL } from "@/src/format";
import { colors, spacing } from "@/src/theme";
import { useToast } from "@/src/toast";
import { Badge, Btn, Card, Empty, Header, KV, Loading, Money, Row, Txt } from "@/src/ui";

export function OpportunityCard({o}:{o:any}){return <Card><Row style={{justifyContent:"space-between"}}><Txt weight="bold">{o.rank??"—"}. {o.symbol}</Txt><Badge label={SIGNAL_LABEL[o.signal]??o.signal??"نامشخص"} tone={o.signal==="buy_watch"?"success":o.signal==="avoid"?"error":"muted"}/></Row><KV k="امتیاز" v={fmt(o.score??0)}/><KV k="ورود" v={<Money rial={Number(o.entry??0)} size={12}/>} /><KV k="حد ضرر" v={<Money rial={Number(o.stop_loss??0)} size={12}/>} /><KV k="حد سود اول" v={<Money rial={Number(o.take_profit_1??0)} size={12}/>} />{(o.reasons_not_to_trade??[]).map((x:string,i:number)=><Txt key={i} style={{fontSize:11,color:colors.warning}}>• {x}</Txt>)}</Card>}

export default function Reports(){
 const toast=useToast(); const [tab,setTab]=useState("opportunities");
 const qc=useQueryClient();
 const alerts=useQuery({queryKey:["alerts"],queryFn:()=>api<any>("/alerts")});
 const read=useMutation({mutationFn:()=>api("/alerts/read-all",{method:"POST"}),onSuccess:()=>qc.invalidateQueries({queryKey:["alerts"]}),onError:(e:any)=>toast(e.message,"error")});
 return <View style={s.root}><Header title="گزارش‌ها" subtitle="گزارش‌های معتبر و هشدارهای شخصی"/><ScrollView contentContainerStyle={{padding:spacing.lg}}>
 <Row style={{flexWrap:"wrap"}}>{[["opportunities","سیگنال‌ها"],["daily","گزارش روزانه"],["alerts","هشدارها"]].map(([k,l])=><Btn key={k} label={l} variant={tab===k?"primary":"ghost"} onPress={()=>setTab(k)}/>)}</Row>
 {tab==="opportunities"?<Card><Txt weight="bold" style={{color:colors.warning}}>سیگنال معاملاتی فعلاً غیرفعال است</Txt><Txt style={{color:colors.muted,fontSize:12,marginTop:spacing.sm,lineHeight:22}}>سیگنال معتبر باید بر پایه قیمت و تاریخچه واقعی، داده بنیادی قابل استناد و کنترل تازگی داده ساخته شود. تا تکمیل این منابع، هیچ پیشنهاد خرید، فروش، قیمت ورود یا حد ضرر نمایشی نمی‌شود.</Txt></Card>:
 tab==="daily"?<Card><Txt weight="bold" style={{color:colors.warning}}>گزارش تحلیلی هنوز آماده نیست</Txt><Txt style={{color:colors.muted,fontSize:12,marginTop:spacing.sm,lineHeight:22}}>گزارش‌های قبلی از داده نمونه ساخته می‌شدند. تولید گزارش جدید تا زمان اتصال منابع واقعی و اعتبارسنجی آن‌ها متوقف شده است.</Txt></Card>:
 (alerts.isLoading?<Loading/>:alerts.isError?<Card><Txt style={{color:colors.warning}}>دریافت هشدارها ناموفق بود.</Txt><Btn label="تلاش دوباره" variant="ghost" onPress={()=>alerts.refetch()}/></Card>:<><Btn label="خواندن همه هشدارها" variant="ghost" loading={read.isPending} onPress={()=>read.mutate()}/>{(alerts.data?.items??[]).map((a:any,i:number)=><Card key={a.id??i}><Txt weight="bold">{a.title??a.message??"هشدار"}</Txt><Txt style={{color:colors.muted,fontSize:11}}>{a.created_at?jalali(a.created_at,true):""}</Txt></Card>)}{(alerts.data?.items??[]).length===0?<Empty text="هشداری ثبت نشده است"/>:null}</>)}
 </ScrollView></View>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
