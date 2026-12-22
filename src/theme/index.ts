import React from "react";
import { StyleSheet as S } from "react-native";
import type Icon from "@expo/vector-icons/Feather";
type Glyph = React.ComponentProps<typeof Icon>["name"];
function createTheme(light: boolean) {
  const bg = light ? "#F6F8FA" : "#07121B",
    panel = light ? "#FFFFFF" : "#11222F",
    line = light ? "#D4E1E8" : "#1C3542",
    muted = light ? "#506777" : "#A2B8C7",
    gold = light ? "#885400" : "#FFCA48",
    debit = light ? "#AA253A" : "#FF939A",
    credit = light ? "#07683E" : "#62E3A2",
    mint = light ? "#007458" : "#5EE0BA",
    white = light ? "#102B3A" : "#F3F8FA";
  const categories: Record<string, [Glyph, string]> = {
    FOOD: ["coffee", light ? "#A34810" : "#FFAF78"],
    GROCERIES: ["shopping-cart", mint],
    TRAVEL: ["navigation", light ? "#195991" : "#87BAFF"],
    SHOPPING: ["shopping-bag", light ? "#81379A" : "#E8A8FF"],
    BILLS: ["zap", gold],
    HEALTH: ["heart", light ? "#AB314B" : "#FF8E9C"],
    SUBSCRIPTIONS: ["repeat", light ? "#285C94" : "#90C8FF"],
    SALARY: ["briefcase", mint],
    REFUND: ["corner-up-left", mint],
    ENTERTAINMENT: ["film", light ? "#6042A0" : "#C1ACFF"],
    RENT: ["home", gold],
  };
  const fallback = light ? "#536E83" : "#91B5CD",
    peak = light ? "#CC8100" : "#FFCA48",
    bar = light ? "#117D84" : "#49C6BE",
    baseline = light ? "#BDD6DB" : "#335563",
    start = light ? "#D5F3ED" : "#144558",
    end = light ? "#F0FAFF" : "#0B2434",
    disabled = light ? "#92AAB4" : "#496573",
    divider = light ? "#B6D5D9" : "#345363";
  const s = S.create({
    screen: { flex: 1, backgroundColor: bg },
    flex: { flexDirection: "row", alignItems: "center" },
    button: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontSize: 29,
      fontFamily: "Manrope_800ExtraBold",
      letterSpacing: -1,
      color: white,
    },
    heading: {
      fontSize: 19,
      fontFamily: "Manrope_800ExtraBold",
      letterSpacing: -0.4,
      color: white,
    },
    name: { fontSize: 15, fontFamily: "Manrope_600SemiBold", color: white },
    sub: { fontSize: 14, color: muted, fontFamily: "Manrope_600SemiBold" },
    small: { fontSize: 12, color: muted, fontFamily: "Manrope_600SemiBold" },
    big: {
      fontSize: 24,
      fontFamily: "Manrope_800ExtraBold",
      letterSpacing: -0.7,
      fontVariant: ["tabular-nums"],
      color: white,
    },
    value: {
      fontFamily: "Manrope_600SemiBold",
      fontVariant: ["tabular-nums"],
      fontSize: 15,
    },
    card: {
      overflow: "hidden",
      borderWidth: 1,
      borderColor: light ? "#C1DFE2" : "#275062",
      padding: 17,
      borderRadius: 28,
      marginTop: 7,
    },
    chip: { paddingVertical: 10, paddingHorizontal: 11, borderRadius: 22 },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      minHeight: 72,
      paddingVertical: 12,
      borderBottomWidth: S.hairlineWidth,
      borderColor: line,
    },
    badge: {
      width: 43,
      height: 43,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
    },
    day: {
      fontSize: 12,
      letterSpacing: 1,
      textTransform: "uppercase",
      fontFamily: "Manrope_600SemiBold",
      color: muted,
      marginTop: 22,
      marginBottom: 5,
    },
    pair: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 14,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderColor: line,
    },
  });

  return {
    light,
    s,
    bg,
    panel,
    muted,
    gold,
    debit,
    credit,
    mint,
    white,
    categories,
    fallback,
    peak,
    bar,
    baseline,
    start,
    end,
    disabled,
    divider,
  };
}
export const themes = { dark: createTheme(false), light: createTheme(true) };
export const Theme = React.createContext({
  ...themes.dark,
  toggle: (): void => {},
});
export const useTheme = () => React.useContext(Theme);

export const actionFill = "#FFCA48",
  actionInk = "#061620";
