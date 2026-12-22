import React, { useEffect, useRef, useContext } from "react";
import {
  Animated,
  AccessibilityInfo,
  Pressable,
  Easing,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "../theme";

export const Reduced = React.createContext(false);
export function ThemeFade() {
  const { bg } = useTheme();
  const reduced = useContext(Reduced);
  const last = useRef(bg);
  const opacity = useRef(new Animated.Value(0)).current;
  const [surface, paint] = React.useState(bg);
  React.useLayoutEffect(() => {
    const previous = last.current;
    last.current = bg;
    if (reduced || previous === bg) {
      opacity.setValue(0);
      return;
    }
    paint(previous);
    opacity.setValue(0.65);
    const fade = Animated.timing(opacity, {
      toValue: 0,
      duration: 210,
      useNativeDriver: true,
    });
    fade.start();
    return () => fade.stop();
  }, [bg, reduced, opacity]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: surface,
        opacity,
      }}
    />
  );
}
export function useReduced() {
  const [reduced, set] = React.useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(set);
    const listener = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      set,
    );
    return () => listener.remove();
  }, []);
  return reduced;
}

const NativeButton = Animated.createAnimatedComponent(Pressable);
export function Tap({
  style,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Pressable>, "style" | "children"> & {
  style?: React.ComponentProps<typeof View>["style"];
  children: React.ReactNode;
}) {
  const [scale] = React.useState(() => new Animated.Value(1));
  const reduced = useContext(Reduced);
  function move(down: boolean) {
    if (reduced) return;
    Animated.spring(scale, {
      toValue: down ? 0.94 : 1,
      stiffness: 460,
      damping: 26,
      mass: 0.65,
      useNativeDriver: true,
    }).start();
  }
  return (
    <NativeButton
      accessibilityRole="button"
      {...props}
      unstable_pressDelay={45}
      onPressIn={() => move(true)}
      onPressOut={() => move(false)}
      onPress={(event) => {
        Haptics.selectionAsync().catch(() => {});
        props.onPress?.(event);
      }}
      style={[style, { transform: [{ scale: reduced ? 1 : scale }] }]}
    >
      {children}
    </NativeButton>
  );
}

export function Reveal({ children }: { children: React.ReactNode }) {
  const reduced = useContext(Reduced);
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [progress]);
  return (
    <Animated.View
      style={
        reduced
          ? undefined
          : {
              opacity: progress,
              transform: [
                {
                  translateY: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [10, 0],
                  }),
                },
              ],
            }
      }
    >
      {children}
    </Animated.View>
  );
}
