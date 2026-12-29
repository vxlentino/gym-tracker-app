import { Tabs } from "expo-router";
import { Dumbbell, Sparkles, User } from "lucide-react-native";
import { Platform } from "react-native";
import { useTheme } from "../../context/ThemeContext";

export default function TabLayout() {
  const { ui } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: ui.accentPrimary,
        tabBarInactiveTintColor: ui.tabBarInactive,
        tabBarStyle: {
          backgroundColor: ui.tabBarBg,
          borderTopColor: ui.tabBarBorder,
          borderTopWidth: 1,
          height: Platform.OS === "android" ? 64 : 84,
          paddingBottom: Platform.OS === "android" ? 10 : 28,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Rutinas",
          tabBarIcon: ({ color, size }) => (
            <Dumbbell size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="personal"
        options={{
          title: "Personal",
          tabBarIcon: ({ color, size }) => (
            <Sparkles size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: "Perfil",
          tabBarIcon: ({ color, size }) => (
            <User size={size - 2} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
