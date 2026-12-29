import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { UIPalette } from "../constants/ui";
import { useTheme } from "../context/ThemeContext";

export default function PantallaCalendario() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { ui: UI } = useTheme();
  const styles = useMemo(() => createStyles(UI), [UI]);
  const [historial, setHistorial] = useState<any[]>([]);

  useEffect(() => {
    cargarHistorial();
  }, []);

  const cargarHistorial = async () => {
    try {
      const datos = await AsyncStorage.getItem("@historial_entrenamientos");
      if (datos !== null) {
        const historialOrdenado = JSON.parse(datos).reverse();
        setHistorial(historialOrdenado);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const eliminarHistorial = (idParaBorrar: string) => {
    Alert.alert(
      "Eliminar sesión",
      "¿Seguro que querés borrar este entrenamiento de tu historial?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            const nuevoHistorial = historial.filter(
              (sesion) => sesion.id !== idParaBorrar,
            );
            setHistorial(nuevoHistorial);
            try {
              const historialParaGuardar = [...nuevoHistorial].reverse();
              await AsyncStorage.setItem(
                "@historial_entrenamientos",
                JSON.stringify(historialParaGuardar),
              );
            } catch (error) {
              console.error(error);
            }
          },
        },
      ],
    );
  };

  const formatearFecha = (fechaISO: string) => {
    const opciones: Intl.DateTimeFormatOptions = {
      weekday: "long",
      day: "numeric",
      month: "long",
    };
    return new Date(fechaISO).toLocaleDateString("es-AR", opciones);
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
        <Text style={styles.tituloPrincipal}>Historial</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: 40 + Math.max(insets.bottom, 16) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {historial.length === 0 ? (
          <Text style={styles.textoVacio}>
            Todavía no completaste ningún entrenamiento.
          </Text>
        ) : (
          historial.map((sesion) => (
            <View key={sesion.id} style={styles.tarjetaHistorial}>
              <View style={styles.cabeceraTarjeta}>
                <View style={styles.infoCabecera}>
                  <Text style={styles.fechaTexto}>
                    {formatearFecha(sesion.fecha)}
                  </Text>
                  <Text style={styles.nombreRutina} numberOfLines={1}>
                    {sesion.rutinaNombre}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.botonEliminar}
                  onPress={() => eliminarHistorial(sesion.id)}
                >
                  <MaterialCommunityIcons
                    name="trash-can-outline"
                    size={20}
                    color={UI.textMuted}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.filaStats}>
                <View style={styles.cajaStat}>
                  <Text style={styles.labelStat}>TIEMPO</Text>
                  <Text style={styles.valorStat}>
                    {formatearTiempo(sesion.tiempo)}
                  </Text>
                </View>
                <View style={styles.separadorMetrica} />
                <View style={styles.cajaStat}>
                  <Text style={styles.labelStat}>VOLUMEN</Text>
                  <Text style={styles.valorStat}>{sesion.volumen} kg</Text>
                </View>
                <View style={styles.separadorMetrica} />
                <View style={styles.cajaStat}>
                  <Text style={styles.labelStat}>EJERCICIOS</Text>
                  <Text style={styles.valorStat}>
                    {sesion.ejercicios.length}
                  </Text>
                </View>
              </View>

              {sesion.notas ? (
                <View style={styles.cajaNotasHistorial}>
                  <MaterialCommunityIcons
                    name="text-box-outline"
                    size={14}
                    color={UI.textMuted}
                    style={{ marginRight: 6, marginTop: 2 }}
                  />
                  <Text style={styles.textoNotasHistorial}>{sesion.notas}</Text>
                </View>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const createStyles = (UI: UIPalette) =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.bgApp },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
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
  scrollContainer: { padding: 16, paddingBottom: 100 },
  textoVacio: {
    color: UI.textMuted,
    textAlign: "center",
    marginTop: 50,
    fontSize: 14,
    fontWeight: "500",
  },
  tarjetaHistorial: {
    backgroundColor: UI.bgCard,
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  cabeceraTarjeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  infoCabecera: { flex: 1, paddingRight: 10 },
  fechaTexto: {
    color: UI.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "capitalize",
    marginBottom: 4,
  },
  nombreRutina: {
    color: UI.textPrimary,
    fontSize: 18,
    fontWeight: "700",
  },
  botonEliminar: {
    padding: 4,
    backgroundColor: UI.bgInput,
    borderRadius: 8,
  },
  filaStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: UI.bgInput,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  cajaStat: { flex: 1, alignItems: "center" },
  labelStat: {
    color: UI.textMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  valorStat: {
    color: UI.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  separadorMetrica: {
    width: 1,
    height: 24,
    backgroundColor: UI.borderSubtle,
  },
  cajaNotasHistorial: {
    flexDirection: "row",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: UI.borderSubtle,
  },
  textoNotasHistorial: {
    flex: 1,
    color: UI.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
});
