import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as ImagePicker from "expo-image-picker";
import { Stack, useFocusEffect, useRouter } from "expo-router";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { UIPalette } from "../constants/ui";
import { useTheme } from "../context/ThemeContext";

const FOTO_PERFIL_KEY = "@foto_perfil_usuario";

export default function PantallaAjustes() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, ui: UI, setTheme } = useTheme();
  const styles = useMemo(() => createStyles(UI), [UI]);

  const [nombreUsuario, setNombreUsuario] = useState("Atleta");
  const [generoUsuario, setGeneroUsuario] = useState<string | null>(null);
  const [fotoPerfil, setFotoPerfil] = useState<string | null>(null);
  const [fotoError, setFotoError] = useState(false);

  const [modalEditarVisible, setModalEditarVisible] = useState(false);
  const [inputNombre, setInputNombre] = useState("");
  const [inputGenero, setInputGenero] = useState<string | null>(null);

  const versionApp = Constants.expoConfig?.version ?? "1.0.0";

  useFocusEffect(
    useCallback(() => {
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

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.btnNavCircular}
          accessibilityLabel="Volver"
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={26}
            color={UI.textPrimary}
          />
        </TouchableOpacity>
        <Text style={styles.tituloPrincipal}>Ajustes</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: 32 + Math.max(insets.bottom, 16) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.tituloSeccion}>Cuenta</Text>
        <View style={styles.tarjeta}>
          <TouchableOpacity
            style={styles.filaOpcion}
            onPress={abrirEditarPerfil}
            activeOpacity={0.75}
          >
            <View style={styles.miniAvatar}>
              {mostrarFoto ? (
                <Image
                  source={{ uri: fotoPerfil! }}
                  style={styles.miniAvatarImagen}
                  resizeMode="cover"
                  onError={() => setFotoError(true)}
                />
              ) : (
                <Text style={styles.miniAvatarTexto}>{inicialUsuario}</Text>
              )}
            </View>
            <View style={styles.filaContenido}>
              <Text style={styles.filaTitulo}>Editar perfil</Text>
              <Text style={styles.filaSubtitulo} numberOfLines={1}>
                {nombreUsuario} · Foto y datos
              </Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={UI.textMuted}
            />
          </TouchableOpacity>
        </View>

        <Text style={styles.tituloSeccion}>Apariencia</Text>
        <View style={styles.tarjeta}>
          <View style={styles.bloqueTema}>
            <View style={styles.encabezadoTema}>
              <View style={styles.iconoBadge}>
                <MaterialCommunityIcons
                  name="theme-light-dark"
                  size={20}
                  color={UI.accentPrimary}
                />
              </View>
              <View style={styles.filaContenido}>
                <Text style={styles.filaTitulo}>Tema</Text>
                <Text style={styles.filaSubtitulo}>
                  {theme === "dark"
                    ? "Oscuro OLED activo"
                    : "Claro limpio activo"}
                </Text>
              </View>
            </View>

            <View style={styles.selectorTema}>
              <TouchableOpacity
                style={[
                  styles.opcionTema,
                  theme === "dark" && styles.opcionTemaActiva,
                ]}
                activeOpacity={0.8}
                onPress={() => setTheme("dark")}
              >
                <MaterialCommunityIcons
                  name="weather-night"
                  size={16}
                  color={theme === "dark" ? "#FFFFFF" : UI.textSecondary}
                />
                <Text
                  style={[
                    styles.textoOpcionTema,
                    theme === "dark" && styles.textoOpcionTemaActiva,
                  ]}
                >
                  Oscuro
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.opcionTema,
                  theme === "light" && styles.opcionTemaActiva,
                ]}
                activeOpacity={0.8}
                onPress={() => setTheme("light")}
              >
                <MaterialCommunityIcons
                  name="white-balance-sunny"
                  size={16}
                  color={theme === "light" ? "#FFFFFF" : UI.textSecondary}
                />
                <Text
                  style={[
                    styles.textoOpcionTema,
                    theme === "light" && styles.textoOpcionTemaActiva,
                  ]}
                >
                  Claro
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <Text style={styles.tituloSeccion}>Aplicación</Text>
        <View style={styles.tarjeta}>
          <View style={styles.filaInfo}>
            <View style={styles.iconoBadge}>
              <MaterialCommunityIcons
                name="information-outline"
                size={20}
                color={UI.accentPrimary}
              />
            </View>
            <View style={styles.filaContenido}>
              <Text style={styles.filaTitulo}>Versión</Text>
              <Text style={styles.filaSubtitulo}>TRACKER</Text>
            </View>
            <Text style={styles.valorVersion}>v{versionApp}</Text>
          </View>
        </View>
      </ScrollView>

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
                    style={styles.avatarModalImagen}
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
    </View>
  );
}

const createStyles = (UI: UIPalette) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: UI.bgApp,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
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
    color: UI.textPrimary,
    fontSize: 18,
    fontWeight: "700",
  },
  scrollContainer: {
    paddingBottom: 48,
  },
  tituloSeccion: {
    color: UI.textSecondary,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 10,
    marginTop: 8,
    marginLeft: 4,
  },
  tarjeta: {
    backgroundColor: UI.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    marginBottom: 20,
    overflow: "hidden",
  },
  filaOpcion: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
  },
  filaInfo: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
  },
  miniAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: UI.accentSoft,
    borderWidth: 1.5,
    borderColor: UI.accentPrimary,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  miniAvatarImagen: {
    width: "100%",
    height: "100%",
  },
  miniAvatarTexto: {
    color: UI.accentPrimary,
    fontSize: 18,
    fontWeight: "800",
  },
  iconoBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: UI.accentSoft,
    justifyContent: "center",
    alignItems: "center",
  },
  filaContenido: {
    flex: 1,
  },
  filaTitulo: {
    color: UI.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 2,
  },
  filaSubtitulo: {
    color: UI.textSecondary,
    fontSize: 12,
    fontWeight: "500",
  },
  valorVersion: {
    color: UI.textSecondary,
    fontSize: 13,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  bloqueTema: {
    padding: 16,
    gap: 14,
  },
  encabezadoTema: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  selectorTema: {
    flexDirection: "row",
    backgroundColor: UI.bgInput,
    borderRadius: 12,
    padding: 4,
    gap: 6,
  },
  opcionTema: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    borderRadius: 9,
  },
  opcionTemaActiva: {
    backgroundColor: UI.accentPrimary,
  },
  textoOpcionTema: {
    color: UI.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  textoOpcionTemaActiva: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  backdropModal: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: UI.modalBackdrop,
  },
  cajaModal: {
    backgroundColor: UI.bgCard,
    width: "88%",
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
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: UI.accentSoft,
    borderWidth: 1.5,
    borderColor: UI.accentPrimary,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  avatarModalImagen: {
    width: "100%",
    height: "100%",
  },
  avatarModalTexto: {
    color: UI.accentPrimary,
    fontSize: 30,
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
  filaBotonesGenero: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },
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
  textoGenero: {
    color: UI.textSecondary,
    fontWeight: "600",
    fontSize: 13,
  },
  textoGeneroActivo: {
    color: UI.accentPrimary,
  },
  filaBotonesAccion: {
    flexDirection: "row",
    gap: 12,
  },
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
  textoBtnPrimarioMitad: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
});
