import React from "react";
import { StyleSheet, View } from "react-native";
import { colors, spacing } from "@/src/theme";

type Props = { children: React.ReactNode };
type State = { error: Error | null };

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State { return { error }; }
  componentDidCatch(error: Error) { console.error("Application boundary:", error); }
  render() {
    if (this.state.error) {
      return <View style={styles.root}><View><React.Fragment /></View></View>;
    }
    return this.props.children;
  }
}
const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.surface, padding: spacing.lg, justifyContent: "center" } });
