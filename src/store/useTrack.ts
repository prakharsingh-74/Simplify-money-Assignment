import { useState, useEffect, useMemo } from "react";
import { AppState } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import Storage from "expo-sqlite/kv-store";
import { empty, singleFlight, sync, request } from "../core/sync";
import { ledger } from "../core/ledger";

export function useTrack(url: string) {
  const [snapshot, setSnapshot] = useState(empty);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const [offline, setOffline] = useState(false);
  const [count, setCount] = useState(0);
  const controller = useMemo(() => {
    let current = empty(),
      loaded = false,
      active = true;
    const refresh = singleFlight(async () => {
      setBusy(true);
      setError(false);
      let pages = 0;
      try {
        if (!loaded) {
          const cache = await Storage.getItem("ledger:" + url);
          if (cache) {
            current = JSON.parse(cache);
            setSnapshot(current);
            setCount(Object.keys(current.book).length);
          }
          loaded = true;
        }
        await sync(
          current,
          (path) => request(url + "/v1" + path),
          async (s) => {
            if (!active) throw Error("Closed");
            await Storage.setItem("ledger:" + url, JSON.stringify(s));
            current = s;
            setCount(Object.keys(s.book).length);
            if (s.at || pages++ % 8 === 0) setSnapshot(s);
          },
        );
      } catch {
        setSnapshot(current);
        setError(true);
      } finally {
        setBusy(false);
      }
    });
    return {
      refresh,
      enable: (value: boolean) => {
        active = value;
      },
    };
  }, [url]);
  useEffect(() => {
    controller.enable(true);
    controller.refresh();
    let lost = false;
    const remove = NetInfo.addEventListener((s) => {
      setOffline(s.isConnected === false);
      if (lost && s.isConnected) controller.refresh();
      lost = s.isConnected === false;
    });
    const listener = AppState.addEventListener("change", (s) => {
      if (s === "active") controller.refresh();
    });
    return () => {
      controller.enable(false);
      remove();
      listener.remove();
    };
  }, [controller]);
  const data = useMemo(
    () => ledger(snapshot.book, snapshot.accounts),
    [snapshot.book, snapshot.accounts],
  );
  return {
    ...data,
    accounts: snapshot.accounts,
    busy,
    offline,
    error,
    count,
    refresh: controller.refresh,
    at: snapshot.at,
  };
}
