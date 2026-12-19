import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { api } from "@/src/api";
import { getPhoneMarketInstruments, enrichWithPhoneQuotes } from "@/src/phone-market";
import { fmt, TYPE_LABEL } from "@/src/format";
import { colors, spacing } from "@/src/theme";
import { Badge, Card, Change, Chips, Empty, ErrorState, Header, Loading, Money, Row, SampleNotice, Txt } from "@/src/ui";

const FILTERS=[{key:"all",label:"همه"},{key:"watchlist",label:"دیدبان"},{key:"stock",label:"سهام"},{key:"fund",label:"صندوق"},{key:"bond",label:"اوراق"},{key:"option",label:"اختیار"}];
export default function Markets(){
 const router=useRouter(); const [filter,setFilter]=useState("all");
 const q=useQuery({queryKey:["instruments"],queryFn:async()=>{
  // Prefer the phone's direct TSETMC connection. Render is only a fallback,
  // so a blocked/unreachable Render instance cannot prevent live phone data.
  try{
   const live=await getPhoneMarketInstruments();
   if(live.length>0)return live;
  }catch{}
  const base=await api<any[]>("/instruments");
  return enrichWithPhoneQuotes(base);
 },refetchInterval:60000});
 const watch=useQuery({queryKey:["watchlist"],queryFn:()=>api<any[]>("/watchlist")});
 if(q.isLoading)return <View style={s.root}><Header title="بازار"/><Loading label="دریافت فهرست نمادها از اینترنت گوشی..."/></View>;
 if(q.isError)return <View style={s.root}><Header title="بازار"/><ErrorState onRetry={q.refetch}/></View>;
 const watched=new Set((watch.data??[]).map((x:any)=>x.symbol));
 const items=(q.data??[]).filter((x:any)=>filter==="all"||(filter==="watchlist"?watched.has(x.symbol):x.type===filter));
 const liveCount=items.filter((x:any)=>x.data_mode==="phone_live_quote").length;
 const isFullLive=liveCount===items.length&&items.length>0;
 return <View style={s.root}><Header title="بازار" subtitle="فهرست مستقیم از نقشه بازار TSETMC"/><ScrollView contentContainerStyle={{padding:spacing.lg,paddingBottom:spacing.xl}}>
 <SampleNotice/><Card><Row style={{justifyContent:"space-between"}}><Txt>نمادهای دریافت‌شده از گوشی</Txt><Badge label={`${fmt(liveCount)} از ${fmt(items.length)} نماد`} tone={isFullLive?"success":"warning"}/></Row><Txt style={{fontSize:11,color:colors.muted,marginTop:spacing.xs}}>در حالت اتصال، فهرست از نقشه بازار TSETMC می‌آید؛ در صورت قطع دسترسی، فقط نمادهای نمونه نمایش داده می‌شوند. قیمت و تغییر روز با برچسب منبع مشخص شده‌اند.</Txt></Card>
 <Chips items={FILTERS} value={filter} onChange={setFilter} testPrefix="market-filter"/>
 {items.length===0?<Empty text={filter==="watchlist"?"هنوز نمادی به دیدبان اضافه نشده است":"نمادی برای نمایش وجود ندارد"}/>:items.map((x:any)=><Pressable key={x.symbol} onPress={()=>router.push(`/instrument/${encodeURIComponent(x.symbol)}`)}><Card><Row style={{justifyContent:"space-between"}}><View style={{flex:1}}><Txt weight="bold">{x.symbol} · {x.name}</Txt><Txt style={{color:colors.muted,fontSize:11}}>{TYPE_LABEL[x.type]??"نماد بازار"}</Txt><Badge label={x.data_mode==="phone_live_quote"?"TSETMC · اینترنت گوشی":"داده نمونه"} tone={x.data_mode==="phone_live_quote"?"success":"warning"}/></View><View style={{alignItems:"flex-end"}}><Change value={Number(x.change_pct??0)}/><Money rial={Number(x.price??0)} size={13}/></View></Row></Card></Pressable>)}
 </ScrollView></View>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
