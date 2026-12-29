import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { DARK_UI, LIGHT_UI, ThemeMode, UIPalette } from "../constants/ui";

const TEMA_STORAGE_KEY = "@tracker_tema";

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  ui: UIPalette;
  setTheme: (nuevoTema: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  isDark: true,
  ui: DARK_UI,
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("dark");

  useEffect(() => {
    let mounted = true;
    const cargarTema = async () => {
      try {
        const guardado = await AsyncStorage.getItem(TEMA_STORAGE_KEY);
        if (mounted && (guardado === "dark" || guardado === "light")) {
          setThemeState(guardado);
        }
      } catch (error) {
        console.error(error);
      }
    };
    void cargarTema();
    return () => {
      mounted = false;
    };
  }, []);

  const setTheme = useCallback((nuevoTema: ThemeMode) => {
    setThemeState(nuevoTema);
    AsyncStorage.setItem(TEMA_STORAGE_KEY, nuevoTema).catch((error) => {
      console.error(error);
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const siguiente: ThemeMode = prev === "dark" ? "light" : "dark";
      AsyncStorage.setItem(TEMA_STORAGE_KEY, siguiente).catch((error) => {
        console.error(error);
      });
      return siguiente;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isDark: theme === "dark",
      ui: theme === "dark" ? DARK_UI : LIGHT_UI,
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
