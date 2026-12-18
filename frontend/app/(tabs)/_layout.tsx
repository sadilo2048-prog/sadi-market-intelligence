import Ionicons from "@react-native-vector-icons/ionicons";
import { Tabs } from "expo-router";
import { colors, font } from "@/src/theme";

const items = [
  {name:"index",title:"داشبورد",icon:"stats-chart-outline"},
  {name:"markets",title:"بازار",icon:"trending-up-outline"},
  {name:"portfolio",title:"پرتفوی",icon:"briefcase-outline"},
  {name:"reports",title:"گزارش‌ها",icon:"document-text-outline"},
] as const;
export default function TabLayout(){return <Tabs screenOptions={{headerShown:false,tabBarActiveTintColor:colors.brand,tabBarInactiveTintColor:colors.muted,tabBarStyle:{backgroundColor:colors.surfaceSecondary,borderTopColor:colors.glassBorder,height:62,paddingBottom:7,paddingTop:6},tabBarLabelStyle:{fontFamily:font.medium,fontSize:10}}}>{items.map(t=><Tabs.Screen key={t.name} name={t.name} options={{title:t.title,tabBarIcon:({color,size})=><Ionicons name={t.icon as any} color={color} size={size}/>}}/>)}</Tabs>;}
