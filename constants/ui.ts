export type ThemeMode = "dark" | "light";

export interface UIPalette {
  bgApp: string;
  bgCard: string;
  bgInput: string;
  bgPill: string;
  bgElevated: string;
  borderSubtle: string;
  borderFocus: string;
  accentPrimary: string;
  accentSoft: string;
  accentSuccess: string;
  bgRowCompleted: string;
  accentWarning: string;
  accentDanger: string;
  accentGold: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  modalBackdrop: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabBarInactive: string;
}

export const DARK_UI: UIPalette = {
  bgApp: "#000000", // Fondo negro OLED puro (estilo Hevy)
  bgCard: "#121214", // Tarjetas y superficies
  bgInput: "#1C1C1E", // Inputs y botones secundarios
  bgPill: "#1C1C1E",
  bgElevated: "#16161B",
  borderSubtle: "#222226", // Bordes finos y discretos
  borderFocus: "#0A84FF", // Borde al escribir
  accentPrimary: "#0A84FF", // Azul principal TRACKER / Hevy
  accentSoft: "rgba(10, 132, 255, 0.14)", // Fondo azul traslúcido para íconos/badges
  accentSuccess: "#34C759", // Verde serie completada
  bgRowCompleted: "#132A13", // Fondo verde oscuro de fila completada
  accentWarning: "#F59E0B", // Amarillo alerta
  accentDanger: "#EF4444", // Rojo eliminar/descartar
  accentGold: "#F59E0B", // Dorado récords
  textPrimary: "#FFFFFF",
  textSecondary: "#A1A1AA",
  textMuted: "#636366",
  modalBackdrop: "rgba(0, 0, 0, 0.8)",
  tabBarBg: "#000000",
  tabBarBorder: "#1F2430",
  tabBarInactive: "#6B7280",
};

export const LIGHT_UI: UIPalette = {
  bgApp: "#F4F5F7", // Fondo gris muy suave estilo minimalista
  bgCard: "#FFFFFF", // Tarjetas blancas limpias
  bgInput: "#ECEEF2", // Inputs y botones secundarios suaves
  bgPill: "#E8EBF0",
  bgElevated: "#F8F9FB",
  borderSubtle: "#E2E5EC", // Bordes sutiles de alto contraste limpio
  borderFocus: "#007AFF", // Borde azul al escribir
  accentPrimary: "#007AFF", // Azul principal legible sobre claro
  accentSoft: "rgba(0, 122, 255, 0.12)", // Fondo azul traslúcido para badges
  accentSuccess: "#16A34A", // Verde serie completada
  bgRowCompleted: "#E6F7EC", // Fondo verde suave de fila completada
  accentWarning: "#D97706", // Amarillo/ámbar legible sobre blanco
  accentDanger: "#DC2626", // Rojo eliminar/descartar
  accentGold: "#D97706", // Dorado récords legible sobre claro
  textPrimary: "#09090B", // Texto principal alto contraste
  textSecondary: "#52525B", // Texto secundario
  textMuted: "#71717A", // Etiquetas discretas
  modalBackdrop: "rgba(0, 0, 0, 0.45)",
  tabBarBg: "#FFFFFF",
  tabBarBorder: "#E2E5EC",
  tabBarInactive: "#71717A",
};

// Exportación por defecto OLED oscuro intacta para compatibilidad (ej. ModalCompartirEntreno)
export const UI: UIPalette = DARK_UI;
