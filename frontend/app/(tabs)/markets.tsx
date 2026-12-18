import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { api } from "@/src/api";
import { fmt, TYPE_LABEL } from "@/src/format";
import { colors, spacing } from "@/src/theme";
import { Card, Change, Chips, Empty, ErrorState, Header, Loading, Money, Row, SampleNotice, Txt } from "@/src/ui";

const FILTERS=[{key:"all",label:"همه"},{key:"watchlist",label:"دیدبان"},{key:"stock",label:"سهام"},{key:"fund",label:"صندوق"},{key:"bond",label:"اوراق"},{key:"option",label:"اختیار"}];
export default function Markets(){
 const router=useRouter(); const [filter,setFilter]=useState("all");
 const q=useQuery({queryKey:["instruments"],queryFn:()=>api<any[]>("/instruments")});
 const watch=useQuery({queryKey:["watchlist"],queryFn:()=>api<any[]>("/watchlist")});
 if(q.isLoading)return <View style={s.root}><Header title="بازار"/><Loading/></View>;
 if(q.isError)return <View style={s.root}><Header title="بازار"/><ErrorState onRetry={q.refetch}/></View>;
 const watched=new Set((watch.data??[]).map((x:any)=>x.symbol));
 const items=(q.data??[]).filter((x:any)=>filter==="all"||(filter==="watchlist"?watched.has(x.symbol):x.type===filter));
 return <View style={s.root}><Header title="بازار" subtitle="سهام، صندوق، اوراق و اختیار"/><ScrollView contentContainerStyle={{padding:spacing.lg,paddingBottom:spacing.xl}}>
 <SampleNotice/><Chips items={FILTERS} value={filter} onChange={setFilter} testPrefix="market-filter"/>
 {items.length===0?<Empty text={filter==="watchlist"?"هنوز نمادی به دیدبان اضافه نشده است":"نمادی برای نمایش وجود ندارد"}/>:items.map((x:any)=><Pressable key={x.symbol} onPress={()=>router.push(`/instrument/${encodeURIComponent(x.symbol)}`)}><Card><Row style={{justifyContent:"space-between"}}><View style={{flex:1}}><Txt weight="bold">{x.symbol} · {x.name}</Txt><Txt style={{color:colors.muted,fontSize:11}}>{TYPE_LABEL[x.type]??x.type}</Txt></View><View style={{alignItems:"flex-end"}}><Change value={Number(x.change_pct??0)}/><Money rial={Number(x.price??0)} size={13}/></View></Row></Card></Pressable>)}
 </ScrollView></View>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
