import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { api } from "@/src/api";
import { jalali } from "@/src/format";
import { colors, spacing } from "@/src/theme";
import { Card, ErrorState, Header, Loading, Markdown, SampleNotice, SectionTitle } from "@/src/ui";
import { OpportunityCard } from "@/app/(tabs)/reports";
export default function ReportScreen(){
 const {id}=useLocalSearchParams<{id:string}>(); const q=useQuery({queryKey:["report",id],queryFn:()=>api<any>(`/reports/${encodeURIComponent(id??"")}`)});
 const r=q.data;
 return <View style={s.root}><Header title="گزارش روزانه" subtitle={r?.created_at?jalali(r.created_at,true):undefined} back/>
 {q.isLoading?<Loading label="در حال بارگذاری گزارش..."/>:q.isError?<ErrorState onRetry={q.refetch}/>:<ScrollView contentContainerStyle={{padding:spacing.lg}}><SampleNotice/><Card><Markdown text={r?.content??"متن گزارش موجود نیست."}/></Card><SectionTitle>فرصت‌های برتر این گزارش</SectionTitle>{(r?.opportunities??[]).map((o:any,i:number)=><OpportunityCard key={o.symbol??i} o={{...o,rank:i+1}}/>)}</ScrollView>}</View>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
