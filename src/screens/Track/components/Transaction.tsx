import React, { memo } from "react";
import { View, Text } from "react-native";
import Icon from "@expo/vector-icons/Feather";
import { Tap } from "../../../components/Motion";
import { useTheme } from "../../../theme";
import { when } from "../../../utils/dates";
import { money, ist, type Payment } from "../../../core/ledger";
function Badge({ t }: { t: Payment }) {
  const { s, categories, fallback } = useTheme();
  const [name, color] = categories[t.category] || ["repeat", fallback];
  return (
    <View style={[s.badge, { backgroundColor: color + "18" }]}>
      <Icon name={name} color={color} size={19} />
    </View>
  );
}
function amount(t: Payment) {
  return t.amount == null ? money(t.original, t.currency) : money(t.amount);
}
export const Row = memo(function Row({
  t,
  heading,
  open,
}: {
  t: Payment;
  heading: string;
  open: (id: string) => void;
}) {
  const { s, debit, credit, gold } = useTheme();
  return (
    <View>
      {!!heading && <Text style={s.day}>{heading}</Text>}
      <Tap onPress={() => open(t.id)} accessibilityRole="button" style={s.row}>
        <Badge t={t} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text numberOfLines={1} style={s.name}>
            {t.merchant}
          </Text>
          <Text numberOfLines={1} style={s.small}>
            {t.account?.bank || "Account"} •{t.account?.last4 || t.raw.account}{" "}
            · {t.date.slice(11, 16)}
          </Text>
        </View>
        <View style={{ alignItems: "flex-end", maxWidth: "48%", gap: 4 }}>
          <Text
            accessibilityLabel={(t.debit ? "Debit " : "Credit ") + amount(t)}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[s.value, { color: t.debit ? debit : credit }]}
          >
            {amount(t)}
          </Text>
          {!!t.reason && (
            <Text style={[s.small, { color: gold }]}>{t.reason}</Text>
          )}
        </View>
      </Tap>
    </View>
  );
});
export function Receipt({ t }: { t: Payment }) {
  const { s, debit, credit, gold } = useTheme();
  const r = t.raw,
    a = t.account;
  const details = [
    ["Status", r.status],
    ["Date", when(t.date)],
    ["Category", t.category],
    ["Account", a ? a.nickname + " • " + a.last4 : r.account_id || r.account],
    ["Bank", a?.bank],
    ["Account type", a?.type],
    ["Account ID", a?.id],
    ["Direction", t.debit ? "Debit" : "Credit"],
    ["Original", money(t.original, t.currency)],
    ["Linked account", r.linked_account || r.counterparty?.account_id],
    ["Counterparty", r.counterparty?.type],
    ["Updated", r.updated_at && when(ist(Date.parse(r.updated_at)))],
    ["Transaction ID", t.id],
  ];
  return (
    <>
      <View style={{ alignItems: "center", gap: 10, marginBottom: 18 }}>
        <Badge t={t} />
        <Text style={[s.name, { textAlign: "center" }]}>{t.merchant}</Text>
        <Text selectable style={[s.big, { color: t.debit ? debit : credit }]}>
          {amount(t)}
        </Text>
        <Text style={{ color: gold }}>
          {t.reason
            ? "Excluded · " + t.reason
            : t.debit
              ? "Included in spending"
              : "Included in earnings"}
        </Text>
      </View>
      {details.map(
        ([k, v]) =>
          v != null && (
            <View style={s.pair} key={k}>
              <Text style={s.sub}>{k}</Text>
              <Text
                selectable
                style={[
                  s.name,
                  { flex: 1, textAlign: "right" },
                  k === "Original" && { color: t.debit ? debit : credit },
                ]}
              >
                {v}
              </Text>
            </View>
          ),
      )}
    </>
  );
}
