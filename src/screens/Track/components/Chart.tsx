import React, { useEffect, useRef, useContext } from "react";
import { Animated, Easing, Pressable, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import Icon from "@expo/vector-icons/Feather";
import { useTheme } from "../../../theme";
import { money, type Payment } from "../../../core/ledger";
import { Reduced } from "../../../components/Motion";
export const Chart = React.memo(function Chart({
  items,
  month,
}: {
  items: Payment[];
  month: string;
}) {
  const { s, peak, bar, baseline, white, muted, debit } = useTheme();
  const days = new Date(
    Date.UTC(+month.slice(0, 4), +month.slice(5), 0),
  ).getUTCDate();
  const bars = React.useMemo(() => {
    const sums: number[] = Array(days).fill(0);
    items.forEach((t) => {
      if (t.debit && !t.reason) sums[+t.date.slice(8, 10) - 1] += t.amount;
    });
    return sums;
  }, [items, days]);
  const max = Math.max(...bars);
  const [selected, select] = React.useState<number | null>(null);
  const width = useRef(1);
  const gesture = useRef({ x: 0, y: 0, drag: false });
  function dayAt(x: number) {
    return Math.max(
      0,
      Math.min(days - 1, Math.floor((days * x) / width.current)),
    );
  }
  const reduced = useContext(Reduced);
  const motion = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.timing(motion, {
      toValue: 1,
      duration: 560,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [motion]);
  const active = selected ?? bars.indexOf(max);
  const dateLabel =
    (selected === null ? "Peak · " : "") +
    (active + 1) +
    " " +
    new Date(month + "-01T00:00:00Z").toLocaleString("en-IN", {
      month: "short",
      timeZone: "UTC",
    }) +
    "   ";
  const label = dateLabel + money(bars[active]);
  function choose(i: number | null) {
    select(i);
    Haptics.selectionAsync().catch(() => {});
  }
  return (
    <View>
      <View
        style={[
          s.flex,
          {
            justifyContent: "space-between",
            marginBottom: 10,
            flexWrap: "wrap",
          },
        ]}
      >
        <Text style={[s.small, { fontSize: 12 }]}>Daily spending</Text>
        <View style={[s.flex, { gap: 5 }]}>
          <Icon name="trending-up" size={13} color={muted} />
          <Text style={[s.small, { color: white }]}>
            {dateLabel}
            <Text style={{ color: debit }}>{money(bars[active])}</Text>
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="adjustable"
        accessibilityLabel="Daily spending"
        accessibilityValue={{ text: label }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) =>
          choose(
            Math.min(
              days - 1,
              Math.max(
                0,
                active + (e.nativeEvent.actionName === "increment" ? 1 : -1),
              ),
            ),
          )
        }
        onLayout={(e) => (width.current = e.nativeEvent.layout.width)}
        onTouchStart={({ nativeEvent: e }) => {
          gesture.current = { x: e.pageX, y: e.pageY, drag: false };
        }}
        onTouchMove={({ nativeEvent: e }) => {
          const g = gesture.current;
          if (
            Math.abs(e.pageX - g.x) > Math.max(6, Math.abs(e.pageY - g.y) * 1.5)
          )
            g.drag = true;
          if (g.drag) select(dayAt(e.locationX));
        }}
        onPress={(e) => {
          if (gesture.current.drag) return;
          const i = dayAt(e.nativeEvent.locationX);
          choose(i === selected ? null : i);
        }}
      >
        <View
          pointerEvents="none"
          style={[s.flex, { height: 64, alignItems: "flex-end" }]}
        >
          {bars.map((v, i) => {
            const height = v ? Math.max(6, (62 * v) / max) : 3;
            const growth = motion.interpolate({
              inputRange: [(i / days) * 0.38, 1],
              outputRange: [0, 1],
              extrapolate: "clamp",
            });
            return (
              <View key={i} style={{ flex: 1, alignItems: "center" }}>
                <Animated.View
                  style={{
                    height,
                    width: "64%",
                    borderRadius: 6,
                    backgroundColor:
                      i === active && (max > 0 || selected !== null)
                        ? peak
                        : v
                          ? bar
                          : baseline,
                    opacity: selected === null || i === active ? 1 : 0.45,
                    transform: reduced
                      ? []
                      : [
                          {
                            translateY: growth.interpolate({
                              inputRange: [0, 1],
                              outputRange: [height / 2, 0],
                            }),
                          },
                          { scaleY: growth },
                        ],
                  }}
                />
              </View>
            );
          })}
        </View>
        <View
          pointerEvents="none"
          style={[s.flex, { justifyContent: "space-between", marginTop: 7 }]}
        >
          {["01", "08", "15", "22", days].map((d) => (
            <Text key={d} style={[s.small, { fontSize: 11 }]}>
              {d}
            </Text>
          ))}
        </View>
      </Pressable>
    </View>
  );
});
