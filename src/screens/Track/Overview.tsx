import React, { useMemo, useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  RefreshControl,
  Modal,
  Pressable,
  useWindowDimensions,
  StyleSheet,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { Tap, Reduced, ThemeFade } from "../../components/Motion";
import { useTheme } from "../../theme";
import { money, ist, type Payment } from "../../core/ledger";
import { snapshot } from "../../core/snapshot";
import { day, monthName, when } from "../../utils/dates";
import type { useTrack } from "../../store/useTrack";
import { Receipt } from "./components/Transaction";

type Glyph = React.ComponentProps<typeof Icon>["name"];
const symbols: [Glyph, number, number][] = [
  ["wallet-outline", 0, 15],
  ["text-box-outline", 20, 0],
  ["bank-outline", 19, 31],
  ["trending-up", 44, 13],
  ["shield-check-outline", 62, 0],
  ["link-variant", 53, 32],
];
const tabs: [string, Glyph][] = [
  ["Home", "home-outline"],
  ["Track", "chart-bar"],
  ["Insights", "robot"],
  ["Invest", "chart-timeline-variant"],
  ["Learn", "book-open-page-variant-outline"],
];
export default function Overview({
  feed,
  details,
}: {
  feed: ReturnType<typeof useTrack>;
  details: (connection?: boolean) => void;
}) {
  const { light, toggle, debit, credit } = useTheme();
  const { rows, accounts, months, busy, offline, error, at, refresh } = feed;
  const summary = useMemo(() => snapshot(rows), [rows]);
  const [sheet, show] = useState("");
  const [item, open] = useState<Payment>();
  const [vote, rate] = useState("");
  const scroll = useRef<ScrollView>(null);
  const reduced = React.useContext(Reduced);
  const { width, height } = useWindowDimensions();
  const u = Math.min(width, 480) / 360;
  const { top, bottom } = useSafeAreaInsets();
  const compact = (height - top - bottom) / u < 755;
  const bg = light ? "#F4F7FB" : "#081620",
    fg = light ? "#102635" : "#F7FAFF",
    accent = light ? "#885400" : "#FFCE50",
    muted = light ? "#526B7B" : "#9EAFC1",
    panel = light ? "#FFFFFF" : "#0D1D28",
    line = light ? "#C9D9E3" : "#263846";
  const row = { flexDirection: "row", alignItems: "center" } as const;
  const label = (size: number, color = fg, regular = false) => ({
    fontSize: size * u,
    color,
    fontFamily: regular ? "Poppins_400Regular" : "Poppins_600SemiBold",
    includeFontPadding: false,
  });
  const cap = { ...label(10, muted), letterSpacing: 0.9 * u };
  const disc = (size: number) =>
    ({
      width: size * u,
      height: size * u,
      borderRadius: size * u,
      alignItems: "center",
      justifyContent: "center",
    }) as const;
  const synced = !!at && !!summary;
  const state = offline
    ? "offline"
    : error
      ? "retry"
      : busy
        ? "syncing"
        : at
          ? "synced"
          : "not synced";
  const titles = [
    "NET WORTH",
    "MY PORTFOLIO",
    summary
      ? "SPENT\n" + day(summary.previous).toUpperCase()
      : "SPENT\nYESTERDAY",
    "LEAKS",
  ];
  const values = [
    accounts.length ? "Unavailable" : "Not set up",
    "Not linked",
    summary ? money(summary.spent) : "No data",
    summary ? summary.repeats.length + " possible" : "No data",
  ];
  const actions = [
    accounts.length ? accounts.length + " accounts →" : "Link accounts →",
    "Coming soon",
    summary ? "View spending →" : "Check sync →",
    summary ? "Review →" : "Check sync →",
  ];
  const panels = [
    "Accounts",
    "My portfolio",
    "Daily spending",
    "Possible repeats",
  ];
  const list =
    sheet === panels[2]
      ? summary?.payments
      : sheet === panels[3]
        ? summary?.repeats
        : undefined;
  const close = () => {
    open(undefined);
    show("");
  };
  const current = item && rows.find((t) => t.id === item.id);
  const modalText: Record<string, string> = {
    Accounts:
      "Account balances and liabilities are unavailable, so net worth cannot be calculated.",
    "My portfolio":
      "Investment holdings are not included in this account feed.",
    "Daily spending": summary
      ? "Posted purchases on " +
        day(summary.previous) +
        " " +
        summary.previous.slice(0, 4) +
        " IST, the day before the latest transaction. Own transfers are excluded."
      : "No payments loaded yet.",
    "Possible repeats": summary
      ? "Same merchant, amount and account on the same day in " +
        monthName(summary.month) +
        ". These additional payments may be intentional."
      : "No payments loaded yet.",
    Invest:
      "The milestone is an illustration from the design. No investment account is linked and no order can be placed here.",
    Learn:
      "Spent includes posted debits. Earned includes posted credits and refunds. Transfers between your own accounts and pending payments are excluded. All dates use Indian Standard Time.",
    Insights:
      "Your monthly figures use posted transactions across linked accounts.",
    Profile: "PS · Demo profile",
    Activity: rows.length + " transactions · " + accounts.length + " accounts",
  };
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: bg }}
    >
      <StatusBar
        barStyle={light ? "dark-content" : "light-content"}
        backgroundColor={bg}
      />
      <View
        style={{ flex: 1, width: "100%", maxWidth: 480, alignSelf: "center" }}
      >
        <View
          style={[
            row,
            {
              paddingHorizontal: 14 * u,
              height: (compact ? 42 : 49) * u,
              borderBottomWidth: 1,
              borderColor: line,
              borderBottomLeftRadius: 14 * u,
              borderBottomRightRadius: 14 * u,
              gap: 11 * u,
            },
          ]}
        >
          <Text style={[label(16), { flex: 1 }]}>Track</Text>
          <Tap
            accessibilityLabel="Linked accounts"
            onPress={() => show("Accounts")}
          >
            <LinearGradient
              colors={light ? ["#DAEBFA", "#EEF7FF"] : ["#284558", "#0E2839"]}
              style={[
                row,
                {
                  paddingHorizontal: 8 * u,
                  height: 32 * u,
                  gap: 6 * u,
                  borderRadius: 22 * u,
                  borderWidth: 1,
                  borderColor: line,
                },
              ]}
            >
              <LinearGradient
                colors={["#75432E", "#DE9155"]}
                style={{
                  width: 21 * u,
                  height: 16 * u,
                  borderRadius: 8 * u,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: "#77402D",
                }}
              >
                <View
                  style={{
                    height: 4 * u,
                    width: 14 * u,
                    backgroundColor: "#522D1E",
                    borderRadius: 5,
                    top: -2,
                  }}
                />
                <View
                  style={{
                    width: 8 * u,
                    height: 2 * u,
                    backgroundColor: "#FFE06E",
                    borderRadius: 4,
                    top: -5 * u,
                  }}
                />
                <View
                  style={{
                    width: 14 * u,
                    height: 6 * u,
                    backgroundColor: "#F3BA80",
                    borderRadius: 8 * u,
                    opacity: 0.62,
                  }}
                />
              </LinearGradient>
              <Text style={label(13)}>{accounts.length}</Text>
            </LinearGradient>
          </Tap>
          <Tap
            accessibilityLabel="Activity and sync status"
            onPress={() => show("Activity")}
            style={[disc(32), { borderWidth: 1, borderColor: line }]}
          >
            <Text style={{ fontSize: 19 * u }}>🔥</Text>
            <View
              style={[
                disc(14),
                {
                  position: "absolute",
                  top: -3,
                  right: -3,
                  backgroundColor: error
                    ? "#D94442"
                    : busy
                      ? "#D89115"
                      : "#139976",
                },
              ]}
            >
              <Icon
                name={error ? "alert" : busy ? "sync" : "check"}
                color="white"
                size={11 * u}
              />
            </View>
          </Tap>
          <Tap
            accessibilityLabel="Profile and appearance"
            onPress={() => show("Profile")}
          >
            <LinearGradient colors={["#FFECAC", "#E6A617"]} style={disc(31)}>
              <Text style={label(13, "#382704")}>PS</Text>
            </LinearGradient>
          </Tap>
        </View>
        <ScrollView
          ref={scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={false}
              onRefresh={refresh}
              colors={[accent]}
              progressBackgroundColor={panel}
            />
          }
          contentContainerStyle={{
            paddingHorizontal: 15 * u,
            paddingTop: 8 * u,
            paddingBottom: 42 * u,
          }}
        >
          <Tap
            onPress={() => details()}
            style={[
              row,
              {
                borderWidth: 1,
                borderColor: light ? "#BDD7DB" : "#494833",
                backgroundColor: light ? "#E0F2F4" : "#0B2839",
                paddingHorizontal: 13 * u,
                borderRadius: 15 * u,
                minHeight: 98 * u,
              },
            ]}
          >
            <View style={{ flex: 1, gap: 7 * u, paddingVertical: 10 * u }}>
              <Text style={[cap, { color: accent }]}>BEHIND THE NUMBERS</Text>
              <Text style={label(15)}>Your money in detail</Text>
              <Text style={[label(12, accent), { marginTop: 6 * u }]}>
                Open details ›
              </Text>
            </View>
            <View style={{ width: 91 * u, height: 61 * u }}>
              {symbols.map(([name, x, y]) => (
                <View
                  key={name}
                  style={[
                    disc(28),
                    {
                      position: "absolute",
                      left: x * u,
                      top: y * u,
                      backgroundColor: "#DBAB241A",
                      borderWidth: 1,
                      borderColor: "#CCA63855",
                    },
                  ]}
                >
                  <Icon name={name} color={accent} size={13 * u} />
                </View>
              ))}
            </View>
          </Tap>
          <View
            style={[
              row,
              {
                justifyContent: "space-between",
                height: (compact ? 40 : 44) * u,
              },
            ]}
          >
            <Text style={[cap, { fontSize: 11 * u }]}>MY SNAPSHOT</Text>
            <Tap hitSlop={10} onPress={() => details()}>
              <Text style={label(12, accent)}>View all</Text>
            </Tap>
          </View>
          <View style={[row, { flexWrap: "wrap", gap: 9 * u }]}>
            {titles.map((title, i) => (
              <Tap
                key={i}
                onPress={() => show(panels[i])}
                style={{
                  width: "48.5%",
                  minHeight: (compact ? 96 : 103) * u,
                  backgroundColor: panel,
                  borderWidth: 1,
                  borderStyle: "dashed",
                  borderColor: line,
                  padding: (compact ? 10 : 12) * u,
                  borderRadius: 15 * u,
                  justifyContent: "space-between",
                }}
              >
                <View
                  style={[
                    row,
                    {
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      minHeight: (compact ? 30 : 36) * u,
                    },
                  ]}
                >
                  <Text style={cap}>{title}</Text>
                  {i >= 2 && (
                    <View
                      style={{
                        padding: 5 * u,
                        borderRadius: 16 * u,
                        backgroundColor: line,
                      }}
                    >
                      <Text style={label(9, muted)}>● {state}</Text>
                    </View>
                  )}
                </View>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={label(
                    15,
                    i > 1 && summary ? (i === 2 ? debit : fg) : muted,
                  )}
                >
                  {values[i]}
                </Text>
                <Text style={[label(11, accent), { marginTop: 3 * u }]}>
                  {actions[i]}
                </Text>
              </Tap>
            ))}
          </View>
          {(!synced || error || offline) && (
            <Tap onPress={() => (error ? details(true) : refresh())}>
              <Text style={[label(11, muted), { marginTop: 8 }]}>
                {error
                  ? "Sync failed · Check connection"
                  : offline
                    ? "Offline · Saved history"
                    : rows.length + " loaded · Partial figures"}
              </Text>
            </Tap>
          )}
          <LinearGradient
            colors={light ? ["#DAF2FB", "#FDFEFF"] : ["#134968", "#071925"]}
            style={{
              padding: (compact ? 13 : 15) * u,
              marginTop: (compact ? 20 : 28) * u,
              borderRadius: 15 * u,
              borderWidth: 1.5,
              borderColor: light ? "#AED9E9" : "#24587A",
              minHeight: (compact ? 211 : 236) * u,
            }}
          >
            <Text style={[cap, { color: accent, fontSize: 11 * u }]}>
              INSIGHT · MILESTONE
            </Text>
            <Text style={[label(19), { marginTop: 11 * u }]}>
              ₹10L by Jul 2034
            </Text>
            <Text style={[label(13, muted, true), { marginTop: 9 * u }]}>
              With a ₹6,800 monthly SIP
            </Text>
            <View
              style={{
                height: 7 * u,
                borderRadius: 6,
                backgroundColor: light ? "#C4DEE8" : "#28485A",
                marginTop: (compact ? 13 : 18) * u,
              }}
            />
            <Text style={[label(10, muted, true), { marginTop: 8 * u }]}>
              Illustration at 12% p.a. Returns not guaranteed. MF investments
              need MF KYC.
            </Text>
            <View
              style={[
                row,
                {
                  marginTop: (compact ? 10 : 15) * u,
                  paddingTop: 10 * u,
                  borderTopWidth: 1,
                  borderColor: line,
                  gap: 8 * u,
                },
              ]}
            >
              {(["thumb-up-outline", "thumb-down-outline"] as const).map(
                (name, i) => (
                  <Tap
                    key={name}
                    accessibilityLabel={i ? "Not useful" : "Useful"}
                    accessibilityState={{ selected: vote === name }}
                    onPress={() => rate(vote === name ? "" : name)}
                    style={[
                      disc(40),
                      { backgroundColor: line, borderRadius: 12 * u },
                    ]}
                  >
                    <Icon
                      name={name}
                      size={18 * u}
                      color={vote === name ? accent : muted}
                    />
                  </Tap>
                ),
              )}
              <View style={{ flex: 1 }} />
              <Tap onPress={() => show("Invest")} hitSlop={10}>
                <Text style={label(13, accent)}>Start SIP ›</Text>
              </Tap>
            </View>
          </LinearGradient>
          <Tap
            style={{
              marginTop: 14 * u,
              backgroundColor: panel,
              padding: 16 * u,
              borderRadius: 15 * u,
            }}
            onPress={() => details()}
          >
            <Text style={cap}>
              {summary ? monthName(summary.month).toUpperCase() : "HISTORY"} ·{" "}
              {rows.length} TRANSACTIONS
            </Text>
            {summary && (
              <Text style={[label(14), { marginVertical: 10 }]}>
                Spent{" "}
                <Text style={{ color: debit }}>
                  {money(months[summary.month].spend)}
                </Text>{" "}
                · Earned{" "}
                <Text style={{ color: credit }}>
                  {money(months[summary.month].income)}
                </Text>
              </Text>
            )}
            <Text style={label(11, muted)}>
              {at ? "Last sync " + when(ist(at)) : "Sync incomplete"}
            </Text>
          </Tap>
        </ScrollView>
        <View
          style={[
            row,
            {
              height: (compact ? 62 : 68) * u + bottom,
              paddingBottom: bottom,
              backgroundColor: light ? "#FFFFFF" : "#0E3040",
              borderTopLeftRadius: 18 * u,
              borderTopRightRadius: 18 * u,
            },
          ]}
        >
          {tabs.map(([name, icon], i) => (
            <Tap
              key={name}
              accessibilityLabel={name}
              accessibilityState={{ selected: i === 1 }}
              onPress={() =>
                i === 0
                  ? scroll.current?.scrollTo({ y: 0, animated: !reduced })
                  : i === 1
                    ? details()
                    : show(name)
              }
              style={{ flex: 1, alignItems: "center", gap: 8 * u }}
            >
              {i === 2 ? (
                <LinearGradient
                  colors={["#107C91", "#08506B"]}
                  style={[
                    disc(79),
                    {
                      marginTop: -48 * u,
                      borderWidth: 9 * u,
                      borderColor: "#123449",
                    },
                  ]}
                >
                  <Icon
                    name="crown"
                    color="#61E271"
                    size={21 * u}
                    style={{ position: "absolute", top: 7 * u }}
                  />
                  <View
                    style={{
                      position: "absolute",
                      width: 40 * u,
                      height: 9 * u,
                      backgroundColor: "#57E474",
                      borderRadius: 9,
                      top: 27 * u,
                    }}
                  />
                  <View
                    style={[
                      disc(36),
                      {
                        backgroundColor: "#DAE9EF",
                        borderWidth: 2,
                        borderColor: "#96ABBE",
                        height: 29 * u,
                        marginTop: 5 * u,
                      },
                    ]}
                  >
                    <View
                      style={[
                        row,
                        {
                          backgroundColor: "#091321",
                          padding: 6 * u,
                          borderRadius: 14 * u,
                          gap: 5 * u,
                        },
                      ]}
                    >
                      {[0, 1].map((k) => (
                        <View
                          key={k}
                          style={{
                            height: 7 * u,
                            width: 4 * u,
                            backgroundColor: "#B6F7FF",
                            borderRadius: 6,
                          }}
                        />
                      ))}
                    </View>
                  </View>
                </LinearGradient>
              ) : (
                <>
                  <Icon
                    name={icon}
                    size={21 * u}
                    color={i === 1 ? accent : muted}
                  />
                  <Text style={label(10, i === 1 ? accent : muted)}>
                    {name}
                  </Text>
                </>
              )}
            </Tap>
          ))}
        </View>
      </View>
      <Modal
        visible={!!sheet}
        transparent
        animationType={reduced ? "none" : "slide"}
        onRequestClose={close}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "#0009",
          }}
        >
          <Pressable
            accessibilityLabel="Dismiss"
            onPress={close}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={{
              maxHeight: "84%",
              backgroundColor: panel,
              padding: 22,
              paddingBottom: 24 + bottom,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
            }}
          >
            <View
              style={[
                row,
                { justifyContent: "space-between", marginBottom: 16 },
              ]}
            >
              <Text style={label(17)}>
                {item ? "Transaction details" : sheet}
              </Text>
              <Tap accessibilityLabel="Close" hitSlop={12} onPress={close}>
                <Icon name="close" size={24} color={fg} />
              </Tap>
            </View>
            <ScrollView>
              {item ? (
                current ? (
                  <Receipt t={current} />
                ) : (
                  <Text style={label(13)}>Payment removed</Text>
                )
              ) : (
                <>
                  <Text style={label(13, muted, true)}>{modalText[sheet]}</Text>
                  {sheet === "Accounts" &&
                    accounts.map((a) => (
                      <Text style={[label(13), { marginTop: 14 }]} key={a.id}>
                        {a.nickname} · •{a.last4}
                      </Text>
                    ))}
                  {sheet === "Activity" && (
                    <Text style={label(13)}>
                      {state} · {at ? when(ist(at)) : "Partial history"}
                    </Text>
                  )}
                  {sheet === "Profile" && (
                    <Tap onPress={toggle}>
                      <Text
                        style={[label(14, accent), { paddingVertical: 15 }]}
                      >
                        Switch to {light ? "dark" : "light"} mode
                      </Text>
                    </Tap>
                  )}
                  {sheet === "Insights" && summary && (
                    <Text style={[label(14), { marginTop: 12 }]}>
                      {monthName(summary.month)} ·{" "}
                      <Text style={{ color: debit }}>
                        {money(months[summary.month].spend)}
                      </Text>{" "}
                      spent
                    </Text>
                  )}
                  {list?.map((t) => (
                    <Tap
                      key={t.id}
                      onPress={() => open(t)}
                      style={[row, { paddingVertical: 14, gap: 8 }]}
                    >
                      <Text style={[label(12), { flex: 1 }]}>
                        {t.merchant} · {day(t.date)}
                      </Text>
                      <Text style={label(12, debit)}>{money(t.amount)}</Text>
                    </Tap>
                  ))}
                  {list?.length === 0 && (
                    <Text style={label(13)}>No matching transactions</Text>
                  )}
                  {!at && (
                    <Text style={label(11, muted)}>
                      Partial history · Sync incomplete
                    </Text>
                  )}
                  <Tap
                    onPress={() => {
                      close();
                      details(
                        ["Profile", "Accounts", "Activity"].includes(sheet),
                      );
                    }}
                  >
                    <Text style={[label(14, accent), { marginTop: 22 }]}>
                      {["Profile", "Accounts", "Activity"].includes(sheet)
                        ? "Connection and sync"
                        : "View transactions"}{" "}
                      →
                    </Text>
                  </Tap>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <ThemeFade />
    </SafeAreaView>
  );
}
