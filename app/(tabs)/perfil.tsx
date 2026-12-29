import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { LineChart } from "react-native-gifted-charts";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { UIPalette } from "../../constants/ui";
import { useTheme } from "../../context/ThemeContext";

const FOTO_PERFIL_KEY = "@foto_perfil_usuario";

export default function PantallaPerfil() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { ui: UI } = useTheme();
  const styles = useMemo(() => createStyles(UI), [UI]);

  const [estadisticas, setEstadisticas] = useState({
    entrenos: 0,
    volumenTotal: 0,
    tiempoTotalSegundos: 0,
  });

  const [nombreUsuario, setNombreUsuario] = useState("Atleta");
  const [generoUsuario, setGeneroUsuario] = useState<string | null>(null);
  const [fotoPerfil, setFotoPerfil] = useState<string | null>(null);
  const [fotoError, setFotoError] = useState(false);

  const [modalEditarVisible, setModalEditarVisible] = useState(false);
  const [inputNombre, setInputNombre] = useState("");
  const [inputGenero, setInputGenero] = useState<string | null>(null);
  const [filtroGrafico, setFiltroGrafico] = useState("Volumen");

  useFocusEffect(
    useCallback(() => {
      cargarHistorial();
      cargarDatosPerfil();
    }, []),
  );

  const cargarDatosPerfil = async () => {
    try {
      const [nombreGuardado, generoGuardado, fotoGuardada] = await Promise.all([
        AsyncStorage.getItem("@nombre_usuario"),
        AsyncStorage.getItem("@genero_usuario"),
        AsyncStorage.getItem(FOTO_PERFIL_KEY),
      ]);

      setNombreUsuario(nombreGuardado || "Atleta");
      setGeneroUsuario(generoGuardado || null);
      setFotoPerfil(fotoGuardada || null);
      setFotoError(false);
    } catch (error) {
      console.error(error);
    }
  };

  const cargarHistorial = async () => {
    try {
      const datos = await AsyncStorage.getItem("@historial_entrenamientos");
      if (datos !== null) {
        const historial = JSON.parse(datos);
        let volTotal = 0;
        let tiempoTotal = 0;
        historial.forEach((sesion: any) => {
          volTotal += sesion.volumen || 0;
          tiempoTotal += sesion.tiempo || 0;
        });
        setEstadisticas({
          entrenos: historial.length,
          volumenTotal: volTotal,
          tiempoTotalSegundos: tiempoTotal,
        });
      }
    } catch (error) {
      console.error(error);
    }
  };

  const formatearTiempo = (segundos: number) => {
    const horas = Math.floor(segundos / 3600);
    const minutos = Math.floor((segundos % 3600) / 60);
    if (horas > 0) return `${horas}h ${minutos}m`;
    return `${minutos}m`;
  };

  const seleccionarFotoPerfil = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permiso requerido",
          "Necesitamos acceso a tu galería de fotos para elegir una foto de perfil.",
        );
        return;
      }

      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!resultado.canceled && resultado.assets?.[0]?.uri) {
        const nuevaUri = resultado.assets[0].uri;
        await AsyncStorage.setItem(FOTO_PERFIL_KEY, nuevaUri);
        setFotoPerfil(nuevaUri);
        setFotoError(false);
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "No se pudo seleccionar la foto de perfil.");
    }
  };

  const quitarFotoPerfil = async () => {
    try {
      await AsyncStorage.removeItem(FOTO_PERFIL_KEY);
      setFotoPerfil(null);
      setFotoError(false);
    } catch (error) {
      console.error(error);
    }
  };

  const abrirOpcionesFoto = () => {
    const opciones: {
      text: string;
      style?: "default" | "cancel" | "destructive";
      onPress?: () => void;
    }[] = [
      {
        text: "Elegir de la galería",
        onPress: () => {
          void seleccionarFotoPerfil();
        },
      },
    ];

    if (fotoPerfil && !fotoError) {
      opciones.push({
        text: "Quitar foto",
        style: "destructive",
        onPress: () => {
          void quitarFotoPerfil();
        },
      });
    }

    opciones.push({ text: "Cancelar", style: "cancel" });

    Alert.alert("Foto de perfil", "Elegí una opción", opciones);
  };

  const abrirEditarPerfil = () => {
    setInputNombre(nombreUsuario);
    setInputGenero(generoUsuario);
    setModalEditarVisible(true);
  };

  const guardarPerfil = async () => {
    try {
      if (inputNombre.trim() !== "") {
        await AsyncStorage.setItem("@nombre_usuario", inputNombre.trim());
        setNombreUsuario(inputNombre.trim());
      }
      if (inputGenero) {
        await AsyncStorage.setItem("@genero_usuario", inputGenero);
        setGeneroUsuario(inputGenero);
      }
      setModalEditarVisible(false);
    } catch (error) {
      console.error(error);
    }
  };

  const mostrarFoto = Boolean(fotoPerfil) && !fotoError;
  const inicialUsuario = (nombreUsuario.trim().charAt(0) || "A").toUpperCase();

  const datosVolumen = [
    { value: 4500, label: "L" },
    { value: 5200, label: "M" },
    { value: 4800, label: "V" },
    { value: 6100, label: "S" },
    { value: 5900, label: "D" },
  ];
  const datosDuracion = [
    { value: 45, label: "L" },
    { value: 60, label: "M" },
    { value: 55, label: "V" },
    { value: 70, label: "S" },
    { value: 65, label: "D" },
  ];
  const datosRepeticiones = [
    { value: 120, label: "L" },
    { value: 140, label: "M" },
    { value: 130, label: "V" },
    { value: 160, label: "S" },
    { value: 150, label: "D" },
  ];

  const datosGrafico =
    filtroGrafico === "Volumen"
      ? datosVolumen
      : filtroGrafico === "Duración"
        ? datosDuracion
        : datosRepeticiones;

  return (
    <ScrollView
      style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}
      contentContainerStyle={{ paddingBottom: 120 }}
    >
      <View style={styles.cabeceraPerfil}>
        <TouchableOpacity
          style={styles.avatarWrapper}
          onPress={abrirOpcionesFoto}
          activeOpacity={0.8}
          accessibilityLabel="Cambiar foto de perfil"
        >
          <View style={styles.avatarContainer}>
            {mostrarFoto ? (
              <Image
                source={{ uri: fotoPerfil! }}
                style={styles.avatarImagen}
                resizeMode="cover"
                onError={() => setFotoError(true)}
              />
            ) : (
              <Text style={styles.avatarTexto}>{inicialUsuario}</Text>
            )}
          </View>
          <View style={styles.badgeCamara}>
            <MaterialCommunityIcons name="camera" size={12} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.infoUsuario}
          onPress={abrirEditarPerfil}
          activeOpacity={0.75}
        >
          <View style={styles.filaNombre}>
            <Text style={styles.nombreUsuario} numberOfLines={1}>
              {nombreUsuario}
            </Text>
            <MaterialCommunityIcons
              name="pencil-outline"
              size={15}
              color={UI.textMuted}
            />
          </View>
          <View style={styles.filaTop}>
            <Text style={styles.labelTop}>Entrenos</Text>
            <Text style={styles.valorTop}>{estadisticas.entrenos}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.botonEngranaje}
          onPress={() => router.push("/ajustes")}
          accessibilityLabel="Abrir ajustes"
        >
          <MaterialCommunityIcons
            name="cog-outline"
            size={24}
            color={UI.textSecondary}
          />
        </TouchableOpacity>
      </View>

      <Text style={styles.tituloSeccion}>Rendimiento</Text>

      <View style={styles.tarjetaGrafico}>
        <View style={styles.filaFiltrosGrafico}>
          {["Duración", "Volumen", "Repeticiones"].map((filtro) => (
            <TouchableOpacity
              key={filtro}
              style={[
                styles.pillFiltro,
                filtroGrafico === filtro && styles.pillFiltroActivo,
              ]}
              onPress={() => setFiltroGrafico(filtro)}
            >
              <Text
                style={[
                  styles.textoPillFiltro,
                  filtroGrafico === filtro && styles.textoPillFiltroActivo,
                ]}
              >
                {filtro}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.graficoWrapper}>
          <LineChart
            data={datosGrafico}
            curved
            areaChart
            color={UI.accentPrimary}
            thickness={2}
            startFillColor={UI.accentPrimary}
            startOpacity={0.2}
            endFillColor="transparent"
            endOpacity={0}
            dataPointsColor={UI.accentPrimary}
            dataPointsRadius={3}
            yAxisThickness={0}
            xAxisThickness={0}
            rulesColor={UI.borderSubtle}
            rulesType="dashed"
            yAxisTextStyle={{
              color: UI.textMuted,
              fontSize: 10,
              fontVariant: ["tabular-nums"],
            }}
            xAxisLabelTextStyle={{
              color: UI.textSecondary,
              fontSize: 11,
              textAlign: "center",
            }}
            noOfSections={4}
            backgroundColor="transparent"
            initialSpacing={15}
            hideDataPoints={false}
          />
        </View>

        <View style={styles.filaResumenStats}>
          <View style={styles.cajaResumen}>
            <Text style={styles.valorResumenAzul}>
              {formatearTiempo(estadisticas.tiempoTotalSegundos)}
            </Text>
            <Text style={styles.labelResumen}>Tiempo Total</Text>
          </View>
          <View style={styles.separadorMetrica} />
          <View style={styles.cajaResumen}>
            <Text style={styles.valorResumen}>
              {estadisticas.volumenTotal.toLocaleString()} kg
            </Text>
            <Text style={styles.labelResumen}>Carga Total</Text>
          </View>
        </View>
      </View>

      <Text style={styles.tituloSeccion}>Accesos rápidos</Text>
      <View style={styles.grillaBotones}>
        <TouchableOpacity
          style={styles.botonInfo}
          onPress={() => router.push("/estadisticas")}
        >
          <View style={styles.iconoBadge}>
            <MaterialCommunityIcons
              name="chart-bar"
              size={22}
              color={UI.accentPrimary}
            />
          </View>
          <Text style={styles.textoBotonInfo}>Estadísticas</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.botonInfo}
          onPress={() => router.push("/catalogo")}
        >
          <View style={styles.iconoBadge}>
            <MaterialCommunityIcons
              name="dumbbell"
              size={22}
              color={UI.accentPrimary}
            />
          </View>
          <Text style={styles.textoBotonInfo}>Biblioteca</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.botonInfo}
          onPress={() => router.push("/medidas")}
        >
          <View style={styles.iconoBadge}>
            <MaterialCommunityIcons
              name="tape-measure"
              size={22}
              color={UI.accentPrimary}
            />
          </View>
          <Text style={styles.textoBotonInfo}>Medidas</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.botonInfo}
          onPress={() => router.push("/calendario")}
        >
          <View style={styles.iconoBadge}>
            <MaterialCommunityIcons
              name="calendar-check"
              size={22}
              color={UI.accentPrimary}
            />
          </View>
          <Text style={styles.textoBotonInfo}>Historial</Text>
        </TouchableOpacity>
      </View>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalEditarVisible}
        onRequestClose={() => setModalEditarVisible(false)}
      >
        <View
          style={[
            styles.backdropModal,
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <View style={styles.cajaModal}>
            <Text style={styles.tituloModal}>Editar perfil</Text>

            <View style={styles.seccionFotoModal}>
              <View style={styles.avatarModal}>
                {mostrarFoto ? (
                  <Image
                    source={{ uri: fotoPerfil! }}
                    style={styles.avatarImagen}
                    resizeMode="cover"
                    onError={() => setFotoError(true)}
                  />
                ) : (
                  <Text style={styles.avatarModalTexto}>{inicialUsuario}</Text>
                )}
              </View>
              <View style={styles.accionesFotoModal}>
                <TouchableOpacity
                  style={styles.btnFotoSecundario}
                  onPress={seleccionarFotoPerfil}
                >
                  <MaterialCommunityIcons
                    name="image-outline"
                    size={16}
                    color={UI.accentPrimary}
                  />
                  <Text style={styles.textoBtnFotoPrimario}>
                    {mostrarFoto ? "Cambiar foto" : "Elegir foto"}
                  </Text>
                </TouchableOpacity>
                {mostrarFoto && (
                  <TouchableOpacity
                    style={styles.btnFotoQuitar}
                    onPress={quitarFotoPerfil}
                  >
                    <MaterialCommunityIcons
                      name="trash-can-outline"
                      size={16}
                      color={UI.accentDanger}
                    />
                    <Text style={styles.textoBtnFotoQuitar}>Quitar</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <Text style={styles.labelFormulario}>Apodo o Nombre</Text>
            <TextInput
              style={styles.inputFormulario}
              value={inputNombre}
              onChangeText={setInputNombre}
              placeholder="Tu nombre"
              placeholderTextColor={UI.textMuted}
            />

            <Text style={styles.labelFormulario}>Género (para mediciones)</Text>
            <View style={styles.filaBotonesGenero}>
              <TouchableOpacity
                style={[
                  styles.botonSeleccionGenero,
                  inputGenero === "Hombre" && styles.botonSeleccionGeneroActivo,
                ]}
                onPress={() => setInputGenero("Hombre")}
              >
                <Text
                  style={[
                    styles.textoGenero,
                    inputGenero === "Hombre" && styles.textoGeneroActivo,
                  ]}
                >
                  Hombre
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.botonSeleccionGenero,
                  inputGenero === "Mujer" && styles.botonSeleccionGeneroActivo,
                ]}
                onPress={() => setInputGenero("Mujer")}
              >
                <Text
                  style={[
                    styles.textoGenero,
                    inputGenero === "Mujer" && styles.textoGeneroActivo,
                  ]}
                >
                  Mujer
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.filaBotonesAccion}>
              <TouchableOpacity
                style={styles.btnSecundarioMitad}
                onPress={() => setModalEditarVisible(false)}
              >
                <Text style={styles.textoBtnSecundarioMitad}>Cerrar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnPrimarioMitad}
                onPress={guardarPerfil}
              >
                <Text style={styles.textoBtnPrimarioMitad}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const createStyles = (UI: UIPalette) =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.bgApp, paddingHorizontal: 16 },
  cabeceraPerfil: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: UI.borderSubtle,
  },
  avatarWrapper: {
    position: "relative",
    marginRight: 16,
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: UI.accentSoft,
    borderWidth: 1.5,
    borderColor: UI.accentPrimary,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  avatarImagen: {
    width: "100%",
    height: "100%",
  },
  avatarTexto: { color: UI.accentPrimary, fontSize: 24, fontWeight: "800" },
  badgeCamara: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: UI.accentPrimary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: UI.bgApp,
  },
  infoUsuario: { flex: 1, marginRight: 10 },
  filaNombre: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  nombreUsuario: {
    color: UI.textPrimary,
    fontSize: 20,
    fontWeight: "800",
    flexShrink: 1,
  },
  filaTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  labelTop: { color: UI.textSecondary, fontSize: 12, fontWeight: "500" },
  valorTop: {
    color: UI.textPrimary,
    fontSize: 13,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  botonEngranaje: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: UI.bgCard,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  tituloSeccion: {
    color: UI.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
    marginTop: 8,
  },
  tarjetaGrafico: {
    backgroundColor: UI.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    padding: 16,
    marginBottom: 24,
  },
  filaFiltrosGrafico: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: UI.bgInput,
    borderRadius: 12,
    padding: 4,
    marginBottom: 24,
  },
  pillFiltro: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  pillFiltroActivo: {
    backgroundColor: UI.accentPrimary,
  },
  textoPillFiltro: { color: UI.textSecondary, fontSize: 12, fontWeight: "600" },
  textoPillFiltroActivo: { color: "#FFFFFF", fontWeight: "700" },
  graficoWrapper: { alignItems: "center", marginLeft: -10 },
  filaResumenStats: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: UI.borderSubtle,
    paddingTop: 16,
    marginTop: 16,
  },
  cajaResumen: { flex: 1, alignItems: "center" },
  valorResumenAzul: {
    color: UI.accentPrimary,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 2,
    fontVariant: ["tabular-nums"],
  },
  valorResumen: {
    color: UI.textPrimary,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 2,
    fontVariant: ["tabular-nums"],
  },
  labelResumen: {
    color: UI.textMuted,
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  separadorMetrica: { width: 1, height: 24, backgroundColor: UI.borderSubtle },
  grillaBotones: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  botonInfo: {
    flexBasis: "48%",
    backgroundColor: UI.bgCard,
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconoBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: UI.accentSoft,
    justifyContent: "center",
    alignItems: "center",
  },
  textoBotonInfo: { color: UI.textPrimary, fontSize: 14, fontWeight: "700" },
  backdropModal: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  tituloModal: {
    color: UI.textPrimary,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 20,
    textAlign: "center",
  },
  seccionFotoModal: {
    alignItems: "center",
    marginBottom: 20,
    gap: 12,
  },
  avatarModal: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: UI.accentSoft,
    borderWidth: 1.5,
    borderColor: UI.accentPrimary,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  avatarModalTexto: {
    color: UI.accentPrimary,
    fontSize: 28,
    fontWeight: "800",
  },
  accionesFotoModal: {
    flexDirection: "row",
    gap: 10,
  },
  btnFotoSecundario: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: UI.accentSoft,
    borderWidth: 1,
    borderColor: UI.accentPrimary,
  },
  textoBtnFotoPrimario: {
    color: UI.accentPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  btnFotoQuitar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: UI.bgInput,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  textoBtnFotoQuitar: {
    color: UI.accentDanger,
    fontSize: 13,
    fontWeight: "600",
  },
  labelFormulario: {
    color: UI.textSecondary,
    fontSize: 12,
    marginBottom: 8,
    fontWeight: "600",
  },
  inputFormulario: {
    backgroundColor: UI.bgInput,
    color: UI.textPrimary,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    fontSize: 15,
    marginBottom: 20,
  },
  filaBotonesGenero: { flexDirection: "row", gap: 10, marginBottom: 24 },
  botonSeleccionGenero: {
    flex: 1,
    backgroundColor: UI.bgInput,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  botonSeleccionGeneroActivo: {
    borderColor: UI.accentPrimary,
    backgroundColor: UI.accentSoft,
  },
  textoGenero: { color: UI.textSecondary, fontWeight: "600", fontSize: 13 },
  textoGeneroActivo: { color: UI.accentPrimary },
  filaBotonesAccion: { flexDirection: "row", gap: 12 },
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
