import { useColorScheme } from "react-native";
import Colors from "@/constants/colors";

export type ThemeColors = typeof Colors.light;

export function useTheme(): ThemeColors {
  const scheme = useColorScheme();
  return scheme === "dark" ? Colors.dark : Colors.light;
}
