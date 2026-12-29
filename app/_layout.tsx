import Constants from "expo-constants";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import { manejarAccionNotificacion } from "../utils/notificacionDescanso";

export const unstable_settings = {
  anchor: "(tabs)",
};

if (Constants.appOwnership !== "expo") {
  try {
    const notifee = require("@notifee/react-native").default;
    const { EventType } = require("@notifee/react-native");

    notifee.onBackgroundEvent(async ({ type, detail }: any) => {
      if (type === EventType.ACTION_PRESS) {
        await manejarAccionNotificacion(detail.pressAction?.id);
      }
    });
  } catch {}
}

export default function RootLayout() {
  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#000000" },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="modal"
          options={{ presentation: "modal", headerShown: true, title: "Modal" }}
        />
      </Stack>
      <StatusBar style="light" />
    </>
  );
}
