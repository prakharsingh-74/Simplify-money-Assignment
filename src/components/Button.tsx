import React from "react";
import Icon from "@expo/vector-icons/Feather";
import { useTheme, actionFill, actionInk } from "../theme";
import { Tap } from "./Motion";
type Glyph = React.ComponentProps<typeof Icon>["name"];
export function Button({
  name,
  label,
  onPress,
  accent = false,
}: {
  name: Glyph;
  label: string;
  onPress: () => void;
  accent?: boolean;
}) {
  const { s, panel, white } = useTheme();
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[
        s.button,
        {
          backgroundColor: accent ? actionFill : panel,
        },
      ]}
    >
      <Icon name={name} size={20} color={accent ? actionInk : white} />
    </Tap>
  );
}
