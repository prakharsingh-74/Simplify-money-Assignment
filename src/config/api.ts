import Constants from "expo-constants";
const host = Constants.expoConfig?.hostUri?.split(":")[0] || "10.0.2.2";
export const defaultUrl =
  process.env.EXPO_PUBLIC_API_URL || "http://" + host + ":4010";
