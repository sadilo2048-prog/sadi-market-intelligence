import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { api } from "@/src/api";
import { fmt, TYPE_LABEL } from "@/src/format";
import { colors, spacing } from "@/src/theme";
import { Card, Change, Empty, ErrorState, Header, Loading, Money, Row, SampleNotice, Txt } from "@/src/ui";
export default function Markets(){
 const router=useRouter(); const q=useQuery({queryKey:["instruments"],queryFn:()=>api<any[]>("/instruments")});
 if(q.isLoading)return <View style={s.root}><Header title="بازار"/><Loading/></View>;
 if(q.isError)return <View style={s.root}><Header title="بازار"/><ErrorState onRetry={q.refetch}/></View>;
 const items=q.data??[];
 return <View style={s.root}><Header title="بازار" subtitle="سهام، صندوق، اوراق و اختیار"/><ScrollView contentContainerStyle={{padding:spacing.lg}}><SampleNotice/>{items.length===0?<Empty text="نمادی برای نمایش وجود ندارد"/>:items.map((x:any)=><Pressable key={x.symbol} onPress={()=>router.push(`/instrument/${encodeURIComponent(x.symbol)}`)}><Card><Row style={{justifyContent:"space-between"}}><Txt weight="bold">{x.symbol} · {x.name}</Txt><Change value={Number(x.change_pct??0)}/></Row><Row style={{justifyContent:"space-between",marginTop:spacing.sm}}><Txt style={{color:colors.muted,fontSize:11}}>{TYPE_LABEL[x.type]??x.type}</Txt><Money rial={Number(x.price??0)} size={13}/></Row></Card></Pressable>)}</ScrollView></View>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
