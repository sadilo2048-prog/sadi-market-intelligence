import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Vazirmatn_400Regular } from "@expo-google-fonts/vazirmatn/400Regular";
import { Vazirmatn_500Medium } from "@expo-google-fonts/vazirmatn/500Medium";
import { Vazirmatn_700Bold } from "@expo-google-fonts/vazirmatn/700Bold";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { I18nManager, LogBox, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/src/components/error-boundary";
import { queryClient } from "@/src/query-client";
import { colors } from "@/src/theme";
import { ToastProvider } from "@/src/toast";

LogBox.ignoreLogs(["Non-serializable values were found in the navigation state"]);
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Vazirmatn: Vazirmatn_400Regular,
    "Vazirmatn-Medium": Vazirmatn_500Medium,
    "Vazirmatn-Bold": Vazirmatn_700Bold,
  });
  if (!fontsLoaded && !fontError) return <GestureHandlerRootView style={styles.root}/>;
  return <GestureHandlerRootView style={styles.root}>
    <SafeAreaProvider><ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <KeyboardProvider>
          <StatusBar style="light"/>
          <ToastProvider><Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:colors.surface}}}/></ToastProvider>
        </KeyboardProvider>
      </QueryClientProvider>
    </ErrorBoundary></SafeAreaProvider>
  </GestureHandlerRootView>;
}
const styles=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
