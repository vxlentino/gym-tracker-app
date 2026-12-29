import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { UIPalette } from "../constants/ui";
import { useTheme } from "../context/ThemeContext";

export default function PantallaMedidas() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { ui: UI } = useTheme();
  const styles = useMemo(() => createStyles(UI), [UI]);

  const [historialMedidas, setHistorialMedidas] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  const [genero, setGenero] = useState<string | null>(null);
  const [modalGeneroVisible, setModalGeneroVisible] = useState(false);

  const [peso, setPeso] = useState("");
  const [pecho, setPecho] = useState("");
  const [brazos, setBrazos] = useState("");
  const [cintura, setCintura] = useState("");
  const [piernas, setPiernas] = useState("");
  const [gluteos, setGluteos] = useState("");

  useEffect(() => {
    cargarDatosIniciales();
  }, []);

  const cargarDatosIniciales = async () => {
    try {
      const datos = await AsyncStorage.getItem("@historial_medidas");
      if (datos !== null) setHistorialMedidas(JSON.parse(datos));

      const generoGuardado = await AsyncStorage.getItem("@genero_usuario");
      if (generoGuardado) {
        setGenero(generoGuardado);
      } else {
        setModalGeneroVisible(true);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const guardarGeneroElegido = async (seleccion: string) => {
    try {
      await AsyncStorage.setItem("@genero_usuario", seleccion);
      setGenero(seleccion);
      setModalGeneroVisible(false);
    } catch (error) {
      console.error(error);
    }
  };

  const guardarNuevaMedida = async () => {
    if (!peso && !pecho && !brazos && !cintura && !piernas && !gluteos) {
      Alert.alert("Campos vacíos", "Ingresá al menos una medida.");
      return;
    }

    const nuevaMedida = {
      id: Date.now().toString(),
      fecha: new Date().toLocaleDateString("es-AR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      datos: {
        peso: peso ? `${peso} kg` : "-",
        pecho: pecho ? `${pecho} cm` : "-",
        brazos: brazos ? `${brazos} cm` : "-",
        cintura: cintura ? `${cintura} cm` : "-",
        piernas: piernas ? `${piernas} cm` : "-",
        gluteos: gluteos ? `${gluteos} cm` : "-",
      },
    };

    const nuevoHistorial = [nuevaMedida, ...historialMedidas];
    setHistorialMedidas(nuevoHistorial);

    try {
      await AsyncStorage.setItem(
        "@historial_medidas",
        JSON.stringify(nuevoHistorial),
      );
    } catch (error) {
      console.error(error);
    }

    setPeso("");
    setPecho("");
    setBrazos("");
    setCintura("");
    setPiernas("");
    setGluteos("");
    setModalVisible(false);
  };

  const eliminarMedida = (id: string) => {
    Alert.alert("Eliminar registro", "¿Borrar permanentemente estas medidas?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          const nuevoHistorial = historialMedidas.filter((m) => m.id !== id);
          setHistorialMedidas(nuevoHistorial);
          try {
            await AsyncStorage.setItem(
              "@historial_medidas",
              JSON.stringify(nuevoHistorial),
            );
          } catch (error) {
            console.error(error);
          }
        },
      },
    ]);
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
        <Text style={styles.tituloPrincipal}>Medidas</Text>
        <TouchableOpacity
          style={styles.btnNavCircular}
          onPress={() => setModalVisible(true)}
        >
          <MaterialCommunityIcons
            name="plus"
            size={22}
            color={UI.textPrimary}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: 48 + Math.max(insets.bottom, 16) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {historialMedidas.length === 0 ? (
          <View style={styles.estadoVacio}>
            <MaterialCommunityIcons
              name="tape-measure"
              size={48}
              color={UI.borderSubtle}
              style={{ marginBottom: 16 }}
            />
            <Text style={styles.textoVacio}>No hay registros todavía.</Text>
            <Text style={styles.textoVacioSecundario}>
              Tocá el "+" arriba para añadir tu progreso corporal.
            </Text>
          </View>
        ) : (
          historialMedidas.map((registro) => (
            <View key={registro.id} style={styles.tarjetaMedida}>
              <View style={styles.cabeceraTarjeta}>
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
                >
                  <MaterialCommunityIcons
                    name="calendar-blank"
                    size={16}
                    color={UI.accentPrimary}
                  />
                  <Text style={styles.fechaTexto}>{registro.fecha}</Text>
                </View>
                <TouchableOpacity
                  style={styles.btnEliminar}
                  onPress={() => eliminarMedida(registro.id)}
                >
                  <MaterialCommunityIcons
                    name="trash-can-outline"
                    size={20}
                    color={UI.textMuted}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.filaDatos}>
                <View style={styles.cajaDato}>
                  <Text style={styles.labelDato}>Peso</Text>
                  <Text style={styles.valorDato}>{registro.datos.peso}</Text>
                </View>
                <View style={styles.cajaDato}>
                  <Text style={styles.labelDato}>Pecho</Text>
                  <Text style={styles.valorDato}>{registro.datos.pecho}</Text>
                </View>
                <View style={styles.cajaDato}>
                  <Text style={styles.labelDato}>Brazos</Text>
                  <Text style={styles.valorDato}>{registro.datos.brazos}</Text>
                </View>
              </View>

              <View style={styles.filaDatos}>
                <View style={styles.cajaDato}>
                  <Text style={styles.labelDato}>Cintura</Text>
                  <Text style={styles.valorDato}>{registro.datos.cintura}</Text>
                </View>
                <View style={styles.cajaDato}>
                  <Text style={styles.labelDato}>Piernas</Text>
                  <Text style={styles.valorDato}>{registro.datos.piernas}</Text>
                </View>
                {genero === "Mujer" ? (
                  <View style={styles.cajaDato}>
                    <Text style={styles.labelDato}>Glúteos</Text>
                    <Text style={styles.valorDato}>
                      {registro.datos.gluteos}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.cajaDato}></View>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* MODAL GÉNERO INICIAL */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalGeneroVisible}
      >
        <View
          style={[
            styles.backdropModal,
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <View style={styles.cajaModal}>
            <Text style={styles.tituloModal}>Perfil Físico</Text>
            <Text style={styles.subtituloModal}>
              Seleccioná para adaptar los músculos a medir. (Podés cambiarlo
              luego).
            </Text>
            <View style={styles.filaBotonesGenero}>
              <TouchableOpacity
                style={styles.btnSeleccionGenero}
                onPress={() => guardarGeneroElegido("Hombre")}
              >
                <MaterialCommunityIcons
                  name="gender-male"
                  size={32}
                  color={UI.textSecondary}
                  style={{ marginBottom: 8 }}
                />
                <Text style={styles.textoGeneroBtn}>Hombre</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnSeleccionGenero}
                onPress={() => guardarGeneroElegido("Mujer")}
              >
                <MaterialCommunityIcons
                  name="gender-female"
                  size={32}
                  color={UI.textSecondary}
                  style={{ marginBottom: 8 }}
                />
                <Text style={styles.textoGeneroBtn}>Mujer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL AGREGAR MEDIDAS */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.backdropModalSheet}>
          <View
            style={[
              styles.sheetModal,
              { paddingBottom: Math.max(insets.bottom, 16) + 16 },
            ]}
          >
            <View style={styles.handleSheet} />
            <Text style={styles.tituloSheet}>Registrar medidas</Text>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 20 }}
            >
              {[
                { label: "Peso", val: peso, set: setPeso, suffix: "kg" },
                { label: "Pecho", val: pecho, set: setPecho, suffix: "cm" },
                { label: "Brazos", val: brazos, set: setBrazos, suffix: "cm" },
                {
                  label: "Cintura",
                  val: cintura,
                  set: setCintura,
                  suffix: "cm",
                },
                {
                  label: "Piernas",
                  val: piernas,
                  set: setPiernas,
                  suffix: "cm",
                },
                ...(genero === "Mujer"
                  ? [
                      {
                        label: "Glúteos",
                        val: gluteos,
                        set: setGluteos,
                        suffix: "cm",
                      },
                    ]
                  : []),
              ].map((item, index) => (
                <View key={index} style={styles.filaInput}>
                  <Text style={styles.labelInput}>{item.label}</Text>
                  <View style={styles.inputWrapper}>
                    <TextInput
                      style={styles.inputFormulario}
                      placeholder="0"
                      placeholderTextColor={UI.textMuted}
                      keyboardType="numeric"
                      value={item.val}
                      onChangeText={item.set}
                    />
                    <Text style={styles.sufijoInput}>{item.suffix}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>

            <View style={styles.filaBotonesAccion}>
              <TouchableOpacity
                style={styles.btnSecundarioMitad}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.textoBtnSecundarioMitad}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnPrimarioMitad}
                onPress={guardarNuevaMedida}
              >
                <Text style={styles.textoBtnPrimarioMitad}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    marginBottom: 16,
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
  scrollContainer: { paddingBottom: 100 },
  estadoVacio: { alignItems: "center", marginTop: 80, paddingHorizontal: 20 },
  textoVacio: {
    color: UI.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 8,
  },
  textoVacioSecundario: {
    color: UI.textSecondary,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
  },
  tarjetaMedida: {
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
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: UI.borderSubtle,
  },
  fechaTexto: { color: UI.textPrimary, fontSize: 14, fontWeight: "600" },
  btnEliminar: { padding: 4, backgroundColor: UI.bgInput, borderRadius: 8 },
  filaDatos: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  cajaDato: { flex: 1, alignItems: "center" },
  labelDato: {
    color: UI.textMuted,
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 4,
  },
  valorDato: {
    color: UI.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  backdropModal: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: UI.modalBackdrop,
  },
  backdropModalSheet: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: UI.modalBackdrop,
  },
  cajaModal: {
    backgroundColor: UI.bgCard,
    width: "85%",
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  sheetModal: {
    backgroundColor: UI.bgCard,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
    borderTopWidth: 1,
    borderTopColor: UI.borderSubtle,
    maxHeight: "90%",
  },
  handleSheet: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: UI.borderSubtle,
    alignSelf: "center",
    marginBottom: 16,
  },
  tituloModal: {
    color: UI.textPrimary,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
    textAlign: "center",
  },
  tituloSheet: {
    color: UI.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 20,
    textAlign: "center",
  },
  subtituloModal: {
    color: UI.textSecondary,
    fontSize: 13,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  filaBotonesGenero: { flexDirection: "row", gap: 12 },
  btnSeleccionGenero: {
    flex: 1,
    backgroundColor: UI.bgInput,
    paddingVertical: 24,
    borderRadius: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  textoGeneroBtn: { color: UI.textPrimary, fontWeight: "600", fontSize: 14 },
  filaInput: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  labelInput: {
    color: UI.textSecondary,
    fontSize: 14,
    fontWeight: "500",
    width: "35%",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    width: "55%",
    backgroundColor: UI.bgInput,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    paddingHorizontal: 12,
  },
  inputFormulario: {
    flex: 1,
    color: UI.textPrimary,
    paddingVertical: 12,
    fontSize: 15,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  sufijoInput: {
    color: UI.textMuted,
    fontSize: 13,
    fontWeight: "600",
    marginLeft: 4,
  },
  filaBotonesAccion: { flexDirection: "row", gap: 12, marginTop: 10 },
  btnSecundarioMitad: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: UI.bgInput,
    alignItems: "center",
  },
  textoBtnSecundarioMitad: {
    color: UI.textSecondary,
    fontSize: 14,
    fontWeight: "600",
  },
  btnPrimarioMitad: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: UI.accentPrimary,
    alignItems: "center",
  },
  textoBtnPrimarioMitad: { color: "#FFF", fontSize: 14, fontWeight: "600" },
});
