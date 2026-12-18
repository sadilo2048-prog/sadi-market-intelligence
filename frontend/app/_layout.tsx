import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { LogBox, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { ErrorBoundary } from "@/src/components/error-boundary";
import { queryClient } from "@/src/query-client";
import { colors } from "@/src/theme";
import { ToastProvider } from "@/src/toast";

LogBox.ignoreLogs(["Non-serializable values were found in the navigation state"]);
export default function RootLayout() {
  return <GestureHandlerRootView style={styles.root}>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <KeyboardProvider>
          <StatusBar style="light"/>
          <ToastProvider><Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:colors.surface}}}/></ToastProvider>
        </KeyboardProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  </GestureHandlerRootView>;
}
const styles=StyleSheet.create({root:{flex:1,backgroundColor:colors.surface}});
