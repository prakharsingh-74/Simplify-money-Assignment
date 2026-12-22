import { Poppins_600SemiBold } from "@expo-google-fonts/poppins/600SemiBold";
import { Poppins_400Regular } from "@expo-google-fonts/poppins/400Regular";
import { useFonts } from "expo-font";
import { Manrope_600SemiBold } from "@expo-google-fonts/manrope/600SemiBold";
import { Manrope_800ExtraBold } from "@expo-google-fonts/manrope/800ExtraBold";
import React, { useState, useMemo } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Storage from "expo-sqlite/kv-store";
import { Reduced, useReduced } from "./components/Motion";
import { Theme, themes } from "./theme";
import { Track } from "./screens";
import { defaultUrl } from "./config/api";
export default function App() {
  const reduced = useReduced();
  const [loaded, fontError] = useFonts({
    Poppins_600SemiBold,
    Poppins_400Regular,
    Manrope_600SemiBold,
    Manrope_800ExtraBold,
  });
  const [mode, setMode] = useState<"dark" | "light">(() =>
    Storage.getItemSync("appearance") === "light" ? "light" : "dark",
  );
  const value = useMemo(
    () => ({
      ...themes[mode],
      toggle: () => {
        const next = mode === "light" ? "dark" : "light";
        Storage.setItemSync("appearance", next);
        setMode(next);
      },
    }),
    [mode],
  );
  const [url, set] = useState(
    () => Storage.getItemSync("endpoint") || defaultUrl,
  );
  return (
    <SafeAreaProvider>
      <Reduced.Provider value={reduced}>
        {(loaded || fontError) && (
          <Theme.Provider value={value}>
            <Track
              key={url}
              url={url}
              change={(v) => {
                Storage.setItemSync("endpoint", v);
                set(v);
              }}
            />
          </Theme.Provider>
        )}
      </Reduced.Provider>
    </SafeAreaProvider>
  );
}
