import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, font, spacing } from "@/src/theme";

type Props = { children: React.ReactNode };
type State = { error: Error | null };

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State { return { error }; }
  componentDidCatch(error: Error) { console.error("Application boundary:", error); }
  render() {
    if (this.state.error) {
      return <View style={styles.root}><Text style={styles.title}>خطایی در اجرای برنامه رخ داد.</Text><Text style={styles.detail}>{this.state.error.message}</Text></View>;
    }
    return this.props.children;
  }
}
const styles = StyleSheet.create({
  root:{flex:1,backgroundColor:colors.surface,padding:spacing.lg,justifyContent:"center"},
  title:{color:colors.errorText,fontFamily:font.bold,fontSize:17,textAlign:"right"},
  detail:{color:colors.muted,fontFamily:font.regular,marginTop:spacing.md,textAlign:"right"},
});
