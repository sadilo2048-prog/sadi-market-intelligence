import Ionicons from "@react-native-vector-icons/ionicons";
import { BlurView } from "expo-blur";
import { useRouter } from "expo-router";
import React from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextStyle, type ViewStyle } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { colors, font, radius, spacing } from "@/src/theme";
import { compact, fmt, pct } from "@/src/format";

type Children = { children?: React.ReactNode };
type TxtProps = Children & { weight?: "regular" | "medium" | "bold"; style?: any; numberOfLines?: number; testID?: string };
export function Txt({children,weight="regular",style,numberOfLines,testID}:TxtProps){return <Text testID={testID} numberOfLines={numberOfLines} style={[{color:colors.onSurface,fontFamily:weight==="bold"?font.bold:weight==="medium"?font.medium:font.regular,fontSize:14,textAlign:"right"},style]}>{children}</Text>;}
export function Row({children,style,...props}:Children & {style?:any;[k:string]:any}){return <View {...props} style={[{flexDirection:"row",alignItems:"center",gap:spacing.sm},style]}>{children}</View>;}
export function Glass({children,style,...props}:Children & {style?:any;[k:string]:any}){return <View {...props} style={[styles.card,style]}><BlurView intensity={22} tint="dark" style={StyleSheet.absoluteFill}/>{children}</View>;}
export function Card({children,style,...props}:Children & {style?:any;[k:string]:any}){return <View {...props} style={[styles.card,style]}>{children}</View>;}
export function Money({rial,size=16,align="right",testID}:{rial:number;size?:number;align?:"left"|"right"|"center";testID?:string}){return <View testID={testID}><Txt weight="bold" style={{fontSize:size,textAlign:align}}>{fmt(rial/10)} تومان</Txt><Txt style={{fontSize:10,color:colors.muted,textAlign:align}}>{fmt(rial)} ریال</Txt></View>;}
export function MoneyCompact({rial}:{rial:number}){return <Txt weight="bold">{compact(rial)} تومان</Txt>;}
export function Change({value,style}:{value:number;style?:any}){const up=value>=0;return <Txt weight="bold" style={[{color:up?colors.successText:colors.errorText},style]}>{pct(value)}</Txt>;}
export function Badge({label,tone="muted",testID}:{label:string;tone?:"success"|"error"|"warning"|"brand"|"muted";testID?:string}){const c=tone==="success"?colors.successText:tone==="error"?colors.errorText:tone==="warning"?colors.warning:tone==="brand"?colors.brand:colors.muted;return <View testID={testID} style={[styles.badge,{borderColor:c}]}><Txt style={{fontSize:11,color:c}}>{label}</Txt></View>;}
export function DataBadge({status,testID}:{status:string;testID?:string}){return <Badge testID={testID} label={status==="ok"?"داده معتبر":status==="partial"?"قیمت زنده؛ تحلیل نمونه":status==="stale"?"داده قدیمی":status==="conflict"?"تعارض داده":status} tone={status==="ok"?"success":"warning"}/>;}
export function Btn({label,onPress,icon,variant="primary",loading=false,disabled=false,style,testID}: {label:string;onPress:()=>void;icon?:string;variant?:"primary"|"ghost";loading?:boolean;disabled?:boolean;style?:any;testID?:string}){return <Pressable testID={testID} disabled={disabled||loading} onPress={onPress} style={[styles.button,variant==="ghost"&&styles.ghost,(disabled||loading)&&{opacity:.55},style]}>{loading?<ActivityIndicator color={colors.brand}/>:<>{icon?<Ionicons name={icon as any} size={17} color={variant==="primary"?colors.onBrand:colors.brand}/>:null}<Txt weight="bold" style={{color:variant==="primary"?colors.onBrand:colors.brand}}>{label}</Txt></>}</Pressable>;}
export function Header({title,subtitle,back=false,right}:{title:string;subtitle?:string;back?:boolean;right?:React.ReactNode}){const router=useRouter();return <View style={styles.header}>{back?<Pressable onPress={()=>router.back()} hitSlop={10}><Ionicons name="arrow-forward" size={22} color={colors.brand}/></Pressable>:null}<View style={{flex:1}}><Txt weight="bold" style={{fontSize:19}}>{title}</Txt>{subtitle?<Txt style={{fontSize:11,color:colors.muted}}>{subtitle}</Txt>:null}</View>{right}</View>;}
export function SectionTitle({children}:{children:React.ReactNode}){return <Txt weight="bold" style={{fontSize:16,marginTop:spacing.lg,marginBottom:spacing.sm}}>{children}</Txt>;}
export function Loading({label="در حال بارگذاری..."}:{label?:string}){return <View style={styles.center}><ActivityIndicator color={colors.brand}/><Txt style={{color:colors.muted,marginTop:spacing.sm}}>{label}</Txt></View>;}
export function ErrorState({onRetry}:{onRetry:()=>void}){return <View style={styles.center}><Txt style={{color:colors.errorText}}>دریافت اطلاعات با خطا مواجه شد.</Txt><Btn label="تلاش دوباره" onPress={onRetry} variant="ghost"/></View>;}
export function Empty({icon="information-circle-outline",text,children}:{icon?:string;text:string;children?:React.ReactNode}){return <View style={styles.center}><Ionicons name={icon as any} size={30} color={colors.muted}/><Txt style={{color:colors.muted,marginVertical:spacing.md}}>{text}</Txt>{children}</View>;}
export function Chips({items,value,onChange,testPrefix}:{items:{key:string;label:string}[];value:string;onChange:(v:string)=>void;testPrefix?:string}){return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:spacing.sm,paddingVertical:spacing.sm}}>{items.map(x=><Pressable key={x.key} testID={testPrefix?testPrefix+"-"+x.key:undefined} onPress={()=>onChange(x.key)} style={[styles.chip,value===x.key&&styles.chipActive]}><Txt style={{fontSize:12,color:value===x.key?colors.brand:colors.muted}}>{x.label}</Txt></Pressable>)}</ScrollView>;}
export function ScoreBar({label,value}:{label:string;value:number}){const n=Math.max(0,Math.min(100,Number(value)||0));return <View style={{marginVertical:spacing.xs}}><Row style={{justifyContent:"space-between"}}><Txt style={{fontSize:12}}>{label}</Txt><Txt style={{fontSize:12,color:colors.brand}}>{fmt(n)}</Txt></Row><View style={styles.track}><View style={[styles.fill,{width:n+"%"}]}/></View></View>;}
export function KV({k,v,testID}:{k:string;v:React.ReactNode;testID?:string}){return <Row testID={testID} style={styles.kv}><Txt style={{color:colors.muted,fontSize:12,flex:1}}>{k}</Txt><View style={{flex:1,alignItems:"flex-end"}}>{typeof v==="string"||typeof v==="number"?<Txt>{v}</Txt>:v}</View></Row>;}
export function LineChart({data,height=120}:{data:number[];height?:number}){const vals=(data||[]).map(Number).filter(Number.isFinite);if(vals.length<2)return <View style={{height,justifyContent:"center"}}><Txt style={{color:colors.muted}}>داده نمودار کافی نیست</Txt></View>;const min=Math.min(...vals),max=Math.max(...vals),range=max-min||1;const pts=vals.map((v,i)=>`${(i/(vals.length-1))*300},${height-8-((v-min)/range)*(height-16)}`).join(" ");return <Svg width="100%" height={height} viewBox={`0 0 300 ${height}`}><Defs><LinearGradient id="chartGold" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={colors.brandSecondary}/><Stop offset="1" stopColor={colors.brand}/></LinearGradient></Defs><Path d={`M ${pts.replace(/ /g," L ")}`} stroke="url(#chartGold)" strokeWidth="2.5" fill="none"/></Svg>;}
export function Markdown({text}:{text:string}){return <Txt style={{lineHeight:24}}>{String(text||"").replace(/\*\*/g,"").replace(/^#+\s*/gm,"")}</Txt>;}
export function SampleNotice(){return <View style={styles.notice}><Txt style={{fontSize:11,color:colors.warning}}>برخی داده‌ها، تاریخچه و تحلیل‌ها هنوز نمونه‌اند؛ فقط قیمت‌های دارای نشان TSETMC مستقیماً از اینترنت گوشی دریافت می‌شوند.</Txt></View>;}
const styles=StyleSheet.create({
 card:{backgroundColor:colors.surfaceSecondary,borderWidth:1,borderColor:colors.glassBorder,borderRadius:radius.lg,padding:spacing.md,marginVertical:spacing.xs,overflow:"hidden"},
 badge:{borderWidth:1,borderRadius:radius.pill,paddingHorizontal:spacing.sm,paddingVertical:3},
 button:{minHeight:46,paddingHorizontal:spacing.md,borderRadius:radius.md,backgroundColor:colors.brand,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:spacing.sm},
 ghost:{backgroundColor:"transparent",borderWidth:1,borderColor:colors.brand},
 header:{minHeight:60,paddingHorizontal:spacing.lg,paddingVertical:spacing.sm,flexDirection:"row",alignItems:"center",gap:spacing.md,borderBottomWidth:1,borderColor:colors.divider},
 center:{alignItems:"center",justifyContent:"center",padding:spacing.xl,gap:spacing.xs},
 chip:{paddingHorizontal:spacing.md,paddingVertical:spacing.sm,borderRadius:radius.pill,borderWidth:1,borderColor:colors.border},
 chipActive:{borderColor:colors.brand,backgroundColor:colors.brandTertiary},
 track:{height:5,borderRadius:5,backgroundColor:colors.surfaceTertiary,overflow:"hidden",marginTop:5},
 fill:{height:5,backgroundColor:colors.brand,borderRadius:5},
 kv:{justifyContent:"space-between",paddingVertical:spacing.sm,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:colors.divider},
 notice:{padding:spacing.sm,backgroundColor:colors.brandTertiary,borderRadius:radius.md,marginVertical:spacing.sm},
});
