import Overview from "./Overview";
import React, { useState, useMemo, useCallback } from "react";
import { Tap, ThemeFade, Reveal, Reduced } from "../../components/Motion";
import { Button } from "../../components/Button";
import { Chart } from "./components/Chart";
import { Row, Receipt } from "./components/Transaction";
import { day, monthName, when } from "../../utils/dates";
import { useTheme, actionFill, actionInk } from "../../theme";
import { clean, money, ist, type Payment } from "../../core/ledger";
import { useTrack } from "../../store/useTrack";
import {
  View,
  Text,
  StyleSheet as S,
  Pressable,
  TextInput,
  FlatList,
  Modal,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Keyboard,
  BackHandler,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import Icon from "@expo/vector-icons/Feather";
import { LinearGradient } from "expo-linear-gradient";
export default function Track({
  url,
  change,
}: {
  url: string;
  change: (url: string) => void;
}) {
  const {
    s,
    bg,
    panel,
    white,
    gold,
    mint,
    debit,
    credit,
    muted,
    light,
    toggle,
    start,
    end,
    disabled,
    divider,
  } = useTheme();
  const reduced = React.useContext(Reduced);
  const feed = useTrack(url);
  const { months, rows, busy, offline, error, count, refresh, at } = feed;
  const [details, setDetails] = useState(false);
  const [selection, pick] = useState("");
  const [search, find] = useState(false);
  const [query, type] = useState("");
  const [filter, setFilter] = useState("All");
  const [sheet, show] = useState("");
  const [id, open] = useState("");
  const [draft, edit] = useState(url);
  const inset = useSafeAreaInsets();
  const keys = Object.keys(months);
  const key = months[selection] ? selection : keys[0];
  const month = months[key];
  const index = keys.indexOf(key);
  const q = clean(React.useDeferredValue(query));
  const data = useMemo(
    () =>
      search
        ? rows.filter((t) => t.search.includes(q))
        : (month?.items || []).filter(
            (t) =>
              filter === "All" ||
              (filter === "Excluded"
                ? !!t.reason
                : !t.reason && t.debit === (filter === "Spent")),
          ),
    [month, rows, search, q, filter],
  );
  const payment = id ? rows.find((t) => t.id === id) : undefined;
  const close = () => {
    show("");
    open("");
  };
  const back = () => {
    find(false);
    type("");
    Keyboard.dismiss();
  };
  React.useEffect(() => {
    if (!details) return;
    const h = BackHandler.addEventListener("hardwareBackPress", () => {
      if (search) back();
      else setDetails(false);
      return true;
    });
    return () => h.remove();
  }, [search, details]);
  const select = (k: string) => {
    pick(k);
    setFilter("All");
    close();
  };
  const render = useCallback(
    ({ item, index }: { item: Payment; index: number }) => {
      const start =
        data[index - 1]?.date.slice(0, 10) !== item.date.slice(0, 10);
      return (
        <Row
          t={item}
          heading={
            start
              ? day(item.date) +
                (search ? " " + item.date.slice(0, 4) : "") +
                "  ·  " +
                ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
                  new Date(item.date.slice(0, 10) + "T00:00:00Z").getUTCDay()
                ]
              : ""
          }
          open={open}
        />
      );
    },
    [data, search],
  );
  const status = offline
    ? "Offline"
    : error
      ? "Sync failed"
      : busy
        ? "Updating"
        : "Synced";
  const message = at
    ? (offline || error || busy ? "Last sync " : "") + when(ist(at))
    : count
      ? count + " loaded · partial history"
      : "No saved history";
  const valid = /^https?:\/\/[^\s/?#]+$/.test(draft.trim());
  if (!details)
    return (
      <Overview
        feed={feed}
        details={(connection = false) => {
          setDetails(true);
          pick("");
          setFilter("All");
          if (connection) show("Connection");
        }}
      />
    );
  return (
    <SafeAreaView style={s.screen}>
      <StatusBar
        barStyle={light ? "dark-content" : "light-content"}
        backgroundColor={bg}
      />
      <View
        style={[s.flex, { paddingHorizontal: 20, paddingVertical: 8, gap: 10 }]}
      >
        {search ? (
          <>
            <Button name="arrow-left" label="Close search" onPress={back} />
            <TextInput
              autoFocus
              value={query}
              onChangeText={type}
              style={[s.name, { flex: 1, fontSize: 17 }]}
              placeholder="Search all merchants"
              placeholderTextColor={muted}
              selectionColor={gold}
            />
            {!!query && (
              <Button name="x" label="Clear search" onPress={() => type("")} />
            )}
          </>
        ) : (
          <>
            <Button
              name="arrow-left"
              label="Back to overview"
              onPress={() => setDetails(false)}
            />
            <Text style={[s.title, { flex: 1 }]}>Track</Text>
            <Button
              name={light ? "moon" : "sun"}
              label={light ? "Switch to dark mode" : "Switch to light mode"}
              onPress={toggle}
            />
            <Button
              name="sliders"
              label="Connection and sync"
              onPress={() => {
                edit(url);
                show("Connection");
              }}
            />
            <Button
              name="search"
              label="Search transactions"
              onPress={() => find(true)}
              accent
            />
          </>
        )}
      </View>
      <Tap
        onPress={refresh}
        accessibilityRole="button"
        accessibilityLabel={status + " " + message + ". Refresh"}
        style={[s.flex, { paddingHorizontal: 21, gap: 7, minHeight: 37 }]}
      >
        {busy ? (
          <ActivityIndicator size={14} color={gold} />
        ) : (
          <Icon
            name={offline || error ? "wifi-off" : "check-circle"}
            size={14}
            color={offline || error ? gold : mint}
          />
        )}
        <Text style={[s.small, { flex: 1 }]}>
          {status} · {message}
        </Text>
        <Text style={[s.small, { color: gold }]}>
          {busy ? "" : error ? "Retry" : "Refresh"}
        </Text>
      </Tap>
      <FlatList
        key={search ? "search" : key}
        data={data}
        keyExtractor={(t) => t.id}
        renderItem={render}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={busy && !!at}
            onRefresh={refresh}
            colors={[gold]}
            progressBackgroundColor={panel}
          />
        }
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
        initialNumToRender={10}
        maxToRenderPerBatch={6}
        updateCellsBatchingPeriod={24}
        windowSize={7}
        ListHeaderComponent={
          <>
            {search ? (
              <Text style={[s.heading, { marginTop: 15 }]}>
                {data.length} matches · {at ? "All months" : "Loaded history"}
              </Text>
            ) : (
              month && (
                <>
                  <Reveal>
                    <LinearGradient
                      colors={[start, end]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={s.card}
                    >
                      <View pointerEvents="none" style={S.absoluteFill}>
                        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                          <View
                            key={i}
                            style={{
                              position: "absolute",
                              top: -184 - i * 6,
                              right: -146 - i * 6,
                              width: 310 + i * 12,
                              height: 310 + i * 12,
                              borderRadius: 240,
                              borderWidth: 1,
                              borderColor: light ? "#16817712" : "#89EFEA13",
                            }}
                          />
                        ))}
                      </View>
                      <View
                        style={[s.flex, { justifyContent: "space-between" }]}
                      >
                        <Tap
                          hitSlop={10}
                          accessibilityLabel="Previous month"
                          disabled={!keys[index + 1]}
                          onPress={() => select(keys[index + 1])}
                        >
                          <Icon
                            name="chevron-left"
                            color={keys[index + 1] ? white : disabled}
                            size={22}
                          />
                        </Tap>
                        <Tap
                          style={[s.flex, { gap: 8, minHeight: 37 }]}
                          onPress={() => show("Choose month")}
                        >
                          <Text style={s.heading}>{monthName(key)}</Text>
                          <Icon name="chevron-down" color={gold} size={17} />
                        </Tap>
                        <Tap
                          hitSlop={10}
                          accessibilityLabel="Next month"
                          disabled={!index}
                          onPress={() => select(keys[index - 1])}
                        >
                          <Icon
                            name="chevron-right"
                            color={index ? white : disabled}
                            size={22}
                          />
                        </Tap>
                      </View>
                      {!at && (
                        <Text style={{ color: gold, textAlign: "center" }}>
                          Partial totals · Sync incomplete
                        </Text>
                      )}
                      <View
                        style={[
                          s.flex,
                          { marginTop: 15, marginBottom: 19, gap: 12 },
                        ]}
                      >
                        {["Spent", "Earned"].map((label, i) => (
                          <Tap
                            key={label}
                            onPress={() =>
                              setFilter(filter === label ? "All" : label)
                            }
                            style={{
                              flex: 1,
                              gap: 5,
                              borderLeftWidth: i,
                              borderColor: divider,
                              paddingLeft: i * 13,
                            }}
                          >
                            <View style={[s.flex, { gap: 5 }]}>
                              <Icon
                                name={i ? "arrow-down-left" : "arrow-up-right"}
                                size={16}
                                color={i ? credit : debit}
                              />
                              <Text style={s.sub}>{label}</Text>
                            </View>
                            <Text
                              adjustsFontSizeToFit
                              numberOfLines={1}
                              style={[s.big, { color: i ? credit : debit }]}
                            >
                              {money(i ? month.income : month.spend)}
                            </Text>
                          </Tap>
                        ))}
                      </View>
                      <View
                        style={{
                          height: 1,
                          backgroundColor: divider,
                          marginBottom: 15,
                        }}
                      />
                      <Chart items={month.items} month={key} />
                    </LinearGradient>
                  </Reveal>
                  <View style={[s.flex, { marginTop: 21, gap: 9 }]}>
                    <Text style={s.heading}>Transactions</Text>
                    <Text
                      style={[
                        s.small,
                        {
                          backgroundColor: panel,
                          paddingHorizontal: 9,
                          paddingVertical: 3,
                          borderRadius: 10,
                        },
                      ]}
                    >
                      {data.length}
                    </Text>
                  </View>
                  <View
                    style={[
                      s.flex,
                      { gap: 6, flexWrap: "wrap", marginTop: 12 },
                    ]}
                  >
                    {["All", "Spent", "Earned", "Excluded"].map((f) => (
                      <Tap
                        key={f}
                        accessibilityState={{ selected: filter === f }}
                        hitSlop={4}
                        onPress={() => setFilter(f)}
                        style={[
                          s.chip,
                          {
                            backgroundColor: f === filter ? actionFill : panel,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: f === filter ? actionInk : white,
                            fontSize: 13,
                            fontFamily: "Manrope_600SemiBold",
                          }}
                        >
                          {f}
                        </Text>
                      </Tap>
                    ))}
                  </View>
                  {filter !== "All" && (
                    <Text style={[s.sub, { marginTop: 12 }]}>
                      {filter === "Spent"
                        ? "Posted debits excluding own transfers."
                        : filter === "Earned"
                          ? "Posted credits including refunds, excluding own transfers."
                          : "Own transfers, unsettled payments and missing INR rates do not affect totals."}
                    </Text>
                  )}
                </>
              )
            )}
          </>
        }
        ListEmptyComponent={
          <View style={{ alignItems: "center", paddingTop: 70, gap: 15 }}>
            <Icon
              name={busy ? "loader" : error ? "wifi-off" : "inbox"}
              size={32}
              color={gold}
            />
            <Text style={s.heading}>
              {busy && !rows.length
                ? "Loading your history"
                : error && !rows.length
                  ? "Couldn’t reach the server"
                  : search
                    ? "No matching merchants"
                    : "No transactions"}
            </Text>
            {error && !rows.length && (
              <Tap onPress={() => show("Connection")}>
                <Text style={{ color: gold }}>Check server address</Text>
              </Tap>
            )}
          </View>
        }
        ListFooterComponent={
          !search && keys[index + 1] ? (
            <Tap style={s.pair} onPress={() => select(keys[index + 1])}>
              <Text style={{ color: gold }}>
                Continue to {monthName(keys[index + 1])} →
              </Text>
            </Tap>
          ) : null
        }
      />
      <Modal
        visible={!!id || !!sheet}
        transparent
        animationType={reduced ? "none" : "slide"}
        onRequestClose={close}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "#020A14A8",
          }}
        >
          <Pressable
            accessibilityLabel="Dismiss"
            style={S.absoluteFill}
            onPress={close}
          />
          <View
            style={{
              maxHeight: "90%",
              backgroundColor: panel,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              padding: 22,
              paddingBottom: 20 + inset.bottom,
            }}
          >
            <View
              style={{
                alignSelf: "center",
                height: 4,
                width: 38,
                borderRadius: 4,
                backgroundColor: muted,
                opacity: 0.4,
                marginTop: -10,
                marginBottom: 8,
              }}
            />
            <View
              style={[
                s.flex,
                { justifyContent: "space-between", marginBottom: 12 },
              ]}
            >
              <Text style={s.heading}>{sheet || "Transaction details"}</Text>
              <Button name="x" label="Close" onPress={close} />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              {id ? (
                payment ? (
                  <Receipt t={payment} />
                ) : (
                  <Text style={s.sub}>
                    This transaction was removed during sync.
                  </Text>
                )
              ) : sheet === "Connection" ? (
                <>
                  <Text style={s.sub}>
                    {rows.length} transactions · {message}
                  </Text>
                  <Text style={[s.name, { marginTop: 22 }]}>
                    Mock server address
                  </Text>
                  <TextInput
                    value={draft}
                    onChangeText={edit}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    style={[
                      s.name,
                      {
                        padding: 14,
                        backgroundColor: bg,
                        marginVertical: 12,
                        borderRadius: 12,
                      },
                    ]}
                  />
                  <Text style={s.sub}>
                    On a phone use your computer’s Wi-Fi IP and port 4010. Only
                    connect to a trusted mock server.
                  </Text>
                  <Tap
                    disabled={!valid}
                    style={[
                      s.chip,
                      {
                        backgroundColor: valid ? actionFill : muted,
                        marginVertical: 18,
                        alignItems: "center",
                      },
                    ]}
                    onPress={() => {
                      close();
                      draft.trim() === url ? refresh() : change(draft.trim());
                    }}
                  >
                    <Text
                      style={{
                        color: actionInk,
                        fontWeight: "700",
                        padding: 6,
                      }}
                    >
                      Connect and sync
                    </Text>
                  </Tap>
                </>
              ) : (
                keys.map((k) => (
                  <Tap key={k} style={s.pair} onPress={() => select(k)}>
                    <Text style={[s.name, { color: k === key ? gold : white }]}>
                      {monthName(k)}
                    </Text>
                    <Text style={s.sub}>
                      {months[k].items.length} transactions
                    </Text>
                  </Tap>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <ThemeFade />
    </SafeAreaView>
  );
}
