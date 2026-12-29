import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { UIPalette } from "../constants/ui";
import { useTheme } from "../context/ThemeContext";

export default function PantallaEstadisticas() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { ui: UI } = useTheme();
  const styles = useMemo(() => createStyles(UI), [UI]);
  const [estadisticas, setEstadisticas] = useState({
    totalEntrenos: 0,
    volumenTotal: 0,
    tiempoTotal: 0,
    mejorVolumen: 0,
    promedioVolumen: 0,
  });

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const datos = await AsyncStorage.getItem("@historial_entrenamientos");
      if (datos !== null) {
        const historial = JSON.parse(datos);
        let volTotal = 0;
        let tiempoTotal = 0;
        let maxVolumen = 0;

        historial.forEach((sesion: any) => {
          const volSesion = sesion.volumen || 0;
          volTotal += volSesion;
          tiempoTotal += sesion.tiempo || 0;
          if (volSesion > maxVolumen) maxVolumen = volSesion;
        });

        const promedio =
          historial.length > 0 ? Math.round(volTotal / historial.length) : 0;
        setEstadisticas({
          totalEntrenos: historial.length,
          volumenTotal: volTotal,
          tiempoTotal: tiempoTotal,
          mejorVolumen: maxVolumen,
          promedioVolumen: promedio,
        });
      }
    } catch (error) {
      console.error(error);
    }
  };

  const formatearTiempo = (s: number) => {
    const horas = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    if (horas > 0) return `${horas}h ${mins}m`;
    return `${mins}m`;
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.btnNavCircular}
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={26}
            color={UI.textPrimary}
          />
        </TouchableOpacity>
        <Text style={styles.tituloPrincipal}>Métricas</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: 36 + Math.max(insets.bottom, 16) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.tarjetaDestaque}>
          <View style={styles.iconoDestaqueWrapper}>
            <MaterialCommunityIcons
              name="trophy-variant"
              size={28}
              color={UI.accentGold}
            />
          </View>
          <Text style={styles.tituloDestaque}>MEJOR SESIÓN</Text>
          <Text style={styles.valorDestaque}>
            {estadisticas.mejorVolumen.toLocaleString()} kg
          </Text>
          <Text style={styles.subtituloDestaque}>
            Récord de volumen desplazado
          </Text>
        </View>

        <Text style={styles.tituloSeccion}>Desempeño general</Text>

        <View style={styles.grillaStats}>
          <View style={styles.cajaStat}>
            <MaterialCommunityIcons
              name="dumbbell"
              size={20}
              color={UI.textSecondary}
              style={{ marginBottom: 8 }}
            />
            <Text style={styles.valorStatAzul}>
              {estadisticas.totalEntrenos}
            </Text>
            <Text style={styles.labelStat}>Total Entrenos</Text>
          </View>

          <View style={styles.cajaStat}>
            <MaterialCommunityIcons
              name="timer-sand"
              size={20}
              color={UI.textSecondary}
              style={{ marginBottom: 8 }}
            />
            <Text style={styles.valorStat}>
              {formatearTiempo(estadisticas.tiempoTotal)}
            </Text>
            <Text style={styles.labelStat}>Tiempo Activo</Text>
          </View>

          <View style={styles.cajaStat}>
            <MaterialCommunityIcons
              name="weight-lifter"
              size={20}
              color={UI.textSecondary}
              style={{ marginBottom: 8 }}
            />
            <Text style={styles.valorStat}>
              {estadisticas.volumenTotal.toLocaleString()}
            </Text>
            <Text style={styles.labelStat}>Kilos Totales</Text>
          </View>

          <View style={styles.cajaStat}>
            <MaterialCommunityIcons
              name="chart-line"
              size={20}
              color={UI.textSecondary}
              style={{ marginBottom: 8 }}
            />
            <Text style={styles.valorStat}>
              {estadisticas.promedioVolumen.toLocaleString()}
            </Text>
            <Text style={styles.labelStat}>Media por sesión</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (UI: UIPalette) =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.bgApp, paddingHorizontal: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 16,
    marginBottom: 8,
  },
  btnNavCircular: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: UI.bgCard,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  tituloPrincipal: {
    fontSize: 16,
    fontWeight: "700",
    color: UI.textPrimary,
  },
  scrollContainer: { paddingBottom: 50 },
  tarjetaDestaque: {
    backgroundColor: "rgba(245, 158, 11, 0.05)",
    padding: 24,
    borderRadius: 20,
    alignItems: "center",
    marginBottom: 32,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.15)",
  },
  iconoDestaqueWrapper: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(245, 158, 11, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  tituloDestaque: {
    color: UI.accentGold,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 4,
  },
  valorDestaque: {
    color: UI.textPrimary,
    fontSize: 32,
    fontWeight: "800",
    marginBottom: 4,
    fontVariant: ["tabular-nums"],
  },
  subtituloDestaque: {
    color: UI.textSecondary,
    fontSize: 12,
    fontWeight: "500",
  },
  tituloSeccion: {
    color: UI.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 16,
  },
  grillaStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  cajaStat: {
    flexBasis: "48%",
    backgroundColor: UI.bgCard,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    alignItems: "center",
  },
  valorStatAzul: {
    color: UI.accentPrimary,
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
    fontVariant: ["tabular-nums"],
  },
  valorStat: {
    color: UI.textPrimary,
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
    fontVariant: ["tabular-nums"],
  },
  labelStat: {
    color: UI.textSecondary,
    fontSize: 11,
    fontWeight: "600",
  },
});
