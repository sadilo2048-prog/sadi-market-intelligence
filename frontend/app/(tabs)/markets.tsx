import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { getPhoneMarketInstruments } from "@/src/phone-market";
import { getWatchlist } from "@/src/watchlist";
import { fmt, TYPE_LABEL } from "@/src/format";
import { colors, spacing } from "@/src/theme";
import { Badge, Btn, Card, Change, Chips, Empty, Header, Loading, Money, Row, Txt } from "@/src/ui";

const FILTERS=[{key:"all",label:"همه"},{key:"watchlist",label:"دیدبان"},{key:"stock",label:"سهام"},{key:"fund",label:"صندوق"},{key:"bond",label:"اوراق"},{key:"option",label:"اختیار"},{key:"other",label:"سایر / نامشخص"}];
export default function Markets(){
 const router=useRouter(); const [filter,setFilter]=useState("all");
 const q=useQuery<any[]>({queryKey:["instruments"],queryFn:()=>getPhoneMarketInstruments(),refetchInterval:60000});
 const watch=useQuery({queryKey:["watchlist"],queryFn:()=>getWatchlist()});
 const watched=new Set((watch.data??[]).map((x:any)=>x.symbol));
 const items=(q.data??[]).filter((x:any)=>filter==="all"||(filter==="watchlist"?watched.has(x.symbol):x.type===filter));
 const liveCount=items.filter((x:any)=>x.data_mode==="phone_live_quote").length;
 const isFullLive=liveCount===items.length&&items.length>0;
 return <View style={s.root}><Header title="بازار" subtitle="دیده‌بان و نمادهای بازار سرمایه"/><ScrollView contentContainerStyle={{padding:spacing.lg,paddingBottom:spacing.xl}}>
 <Card><Row style={{justifyContent:"space-between"}}><Txt weight="bold">وضعیت داده بازار</Txt><Badge label={q.isError?"اتصال برقرار نیست":q.isLoading?"در حال دریافت":`${fmt(liveCount)} از ${fmt(items.length)} نماد زنده`} tone={isFullLive?"success":"warning"}/></Row><Txt style={{fontSize:11,color:colors.muted,marginTop:spacing.xs,lineHeight:20}}>{q.isError?(q.error instanceof Error?q.error.message:"دریافت نقشه بازار ناموفق بود."):"فهرست نمادها مستقیماً از TSETMC دریافت می‌شود. در صورت قطع اتصال، داده ساختگی جایگزین نخواهد شد."}</Txt><Btn label="به‌روزرسانی بازار" icon="refresh-outline" variant="ghost" loading={q.isFetching} onPress={()=>q.refetch()}/></Card>
 <Chips items={FILTERS} value={filter} onChange={setFilter} testPrefix="market-filter"/>
 {q.isLoading?<Loading label="دریافت فهرست نمادها از اینترنت گوشی..."/>:q.isError?<Card><Txt weight="bold">فهرست زنده فعلاً در دسترس نیست</Txt><Txt style={{color:colors.muted,fontSize:12,marginTop:spacing.sm,lineHeight:20}}>فیلترها و بخش‌های بازار در دسترس هستند؛ به محض برقراری ارتباط، نمادهای معتبر در همین صفحه نمایش داده می‌شوند.</Txt><Btn label="تلاش دوباره" onPress={()=>q.refetch()}/></Card>:items.length===0?<Empty text={filter==="watchlist"?"هنوز نمادی به دیدبان اضافه نشده است":filter==="all"?"نمادی برای نمایش وجود ندارد":"نمادی با دسته‌بندی تأییدشده در این گروه از پاسخ فعلی TSETMC پیدا نشد؛ گروه «سایر / نامشخص» را بررسی کنید."}/>:items.map((x:any)=><Pressable key={x.symbol} onPress={()=>router.push(`/instrument/${encodeURIComponent(x.symbol)}`)}><Card><Row style={{justifyContent:"space-between"}}><View style={{flex:1}}><Txt weight="bold">{x.symbol} · {x.name}</Txt><Txt style={{color:colors.muted,fontSize:11}}>{TYPE_LABEL[x.type]??"نماد بازار"}</Txt><Badge label="TSETMC · اینترنت گوشی" tone="success"/></View><View style={{alignItems:"flex-end"}}><Change value={Number(x.change_pct??0)}/><Money rial={Number(x.price??0)} size={13}/></View></Row></Card></Pressable>)}
 </ScrollView></View>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
