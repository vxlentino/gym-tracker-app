import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useRef, useState } from "react";
import {
  Alert,
  ImageBackground,
  Modal,
  PixelRatio,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ViewShot from "react-native-view-shot";
import { UI } from "../constants/ui";

import { Caveat_700Bold, useFonts } from "@expo-google-fonts/caveat";
import Constants from "expo-constants";

type Props = {
  visible: boolean;
  onClose: () => void;
  rutinaNombre: string;
  tiempoSegundos: number;
  volumen: number;
  series: number;
  ejerciciosCount: number;
  records: number;
};

export default function ModalCompartirEntreno({
  visible,
  onClose,
  rutinaNombre,
  tiempoSegundos,
  volumen,
  series,
  ejerciciosCount,
  records,
}: Props) {
  const insets = useSafeAreaInsets();
  const viewShotRef = useRef<any>(null);

  const pixelRatio = PixelRatio.get();
  const anchoIG = Math.round(1440 / pixelRatio);
  const altoIG = Math.round(2560 / pixelRatio);

  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [estilo, setEstilo] = useState<"clasico" | "neon">("clasico");
  const [guardando, setGuardando] = useState(false);
  const [fuentesCargadas] = useFonts({
    Caveat_700Bold,
  });

  // Formato fecha DD.MM.AA (ej: 23.12.26)
  const hoy = new Date();
  const fechaFormateada = `${String(hoy.getDate()).padStart(2, "0")}.${String(
    hoy.getMonth() + 1,
  ).padStart(2, "0")}.${String(hoy.getFullYear()).slice(-2)}`;

  // Formato duración
  const horas = Math.floor(tiempoSegundos / 3600);
  const mins = Math.max(1, Math.floor((tiempoSegundos % 3600) / 60));
  const duracionCorta = horas > 0 ? `${horas}h ${mins}m` : `${mins} min`;
  const duracionNeon = horas > 0 ? `${horas} H ${mins} MIN` : `${mins} MIN`;

  const elegirDeGaleria = async () => {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert(
        "Permiso necesario",
        "Habilitá el acceso a tu galería para elegir una foto.",
      );
      return;
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 1,
    });

    if (!res.canceled && res.assets[0]?.uri) {
      setFotoUri(res.assets[0].uri);
    }
  };

  const tomarFoto = async () => {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert(
        "Permiso necesario",
        "Habilitá el permiso de cámara para sacar una foto.",
      );
      return;
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 1,
    });

    if (!res.canceled && res.assets[0]?.uri) {
      setFotoUri(res.assets[0].uri);
    }
  };

  const guardarEnGaleria = async () => {
    try {
      setGuardando(true);

      if (Constants.appOwnership === "expo") {
        Alert.alert(
          "Solo disponible en el APK",
          "Expo Go en Android no permite guardar directo en la galería. Probá este botón desde tu APK instalado de Repx.",
        );
        return;
      }

      if (!viewShotRef.current?.capture) {
        throw new Error("La vista previa no está lista todavía.");
      }

      const uri: string = await viewShotRef.current.capture();
      const fileUri = uri.startsWith("file://") ? uri : `file://${uri}`;

      const MediaLibrary = require("expo-media-library/legacy");

      try {
        await MediaLibrary.saveToLibraryAsync(fileUri);
        Alert.alert("¡Listo!", "La foto se guardó en tu galería.");
        return;
      } catch {
        const permiso = await MediaLibrary.requestPermissionsAsync(true);
        if (!permiso.granted) {
          Alert.alert(
            "Permiso necesario",
            "Activá el permiso de Fotos en los ajustes de Repx para guardar en tu galería.",
          );
          return;
        }
        await MediaLibrary.saveToLibraryAsync(fileUri);
        Alert.alert("¡Listo!", "La foto se guardó en tu galería.");
      }
    } catch (e: any) {
      console.error(e);
      Alert.alert(
        "Error al guardar",
        e?.message || "No se pudo guardar la imagen en la galería.",
      );
    } finally {
      setGuardando(false);
    }
  };

  const contenidoPoster = (
    <View style={styles.overlayContenedor}>
      {estilo === "clasico" ? (
        /* ESTILO 1: EDITORIAL / CLÁSICO */
        <>
          <LinearGradient
            colors={["rgba(0,0,0,0.55)", "transparent", "rgba(0,0,0,0.75)"]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.bloqueSuperiorClasico}>
            <Text style={styles.tituloClasico}>entrenamiento{"\n"}hecho</Text>
            <View style={styles.filaMetaClasica}>
              <Text style={styles.metaTexto}>{duracionCorta}</Text>
              <Text style={styles.metaTexto}>{fechaFormateada}</Text>
            </View>
          </View>

          <View style={styles.bloqueInferiorClasico}>
            <View style={styles.tablaStats}>
              <View style={styles.filaStat}>
                <Text style={styles.labelStat}>volumen</Text>
                <Text style={styles.valorStat}>
                  {volumen.toLocaleString()} kg
                </Text>
              </View>
              <View style={styles.filaStat}>
                <Text style={styles.labelStat}>series</Text>
                <Text style={styles.valorStat}>{series}</Text>
              </View>
              <View style={styles.filaStat}>
                <Text style={styles.labelStat}>ejercicios</Text>
                <Text style={styles.valorStat}>{ejerciciosCount}</Text>
              </View>
              <View style={styles.filaStat}>
                <Text style={styles.labelStat}>récords</Text>
                <Text style={styles.valorStat}>{records}</Text>
              </View>
            </View>

            <Text style={styles.marcaClasica}>REPX</Text>
          </View>
        </>
      ) : (
        /* ESTILO 2: NEÓN / IMPACTO */
        <>
          <LinearGradient
            colors={["rgba(0,0,0,0.55)", "transparent", "rgba(0,0,0,0.75)"]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.contenedorNeon}>
            <View style={styles.bloqueNeonCentro}>
              <Text
                style={[
                  styles.textoNeonGrande,
                  fuentesCargadas && { fontFamily: "Caveat_700Bold" },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {rutinaNombre.toUpperCase()}
              </Text>

              <Text
                style={[
                  styles.textoNeonDato,
                  fuentesCargadas && { fontFamily: "Caveat_700Bold" },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {volumen.toLocaleString("es-AR")} KG
              </Text>

              <Text
                style={[
                  styles.textoNeonDato,
                  fuentesCargadas && { fontFamily: "Caveat_700Bold" },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {duracionNeon}
              </Text>

              <Text
                style={[
                  styles.textoNeonDato,
                  fuentesCargadas && { fontFamily: "Caveat_700Bold" },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {series} SERIES
              </Text>
            </View>

            <Text
              style={[
                styles.marcaNeon,
                fuentesCargadas && { fontFamily: "Caveat_700Bold" },
              ]}
            >
              Repx
            </Text>
          </View>
        </>
      )}
    </View>
  );

  return (
    <Modal animationType="slide" visible={visible} onRequestClose={onClose}>
      <View
        style={[
          styles.pantalla,
          {
            paddingTop: Math.max(insets.top, 16),
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.headerSide}>
            <Text style={styles.btnCerrar}>Cerrar</Text>
          </TouchableOpacity>
          <Text style={styles.tituloHeader}>Crear foto</Text>
          <View style={styles.headerSide} />
        </View>

        {/* VISTA PREVIA 9:16 */}
        <View style={styles.zonaPreview}>
          <View style={styles.posterFrame}>
            <ViewShot
              ref={viewShotRef}
              options={{
                format: "png",
                quality: 1,
                result: "tmpfile",
                width: anchoIG,
                height: altoIG,
              }}
              style={{ flex: 1, width: "100%", height: "100%" }}
            >
              {fotoUri ? (
                <ImageBackground
                  source={{ uri: fotoUri }}
                  style={styles.fondoPoster}
                  resizeMode="cover"
                >
                  {contenidoPoster}
                </ImageBackground>
              ) : (
                <LinearGradient
                  colors={["#141418", "#050507"]}
                  style={styles.fondoPoster}
                >
                  {contenidoPoster}
                </LinearGradient>
              )}
            </ViewShot>

            {!fotoUri && (
              <TouchableOpacity
                style={styles.hintSinFotoOverlay}
                onPress={elegirDeGaleria}
                activeOpacity={0.8}
              >
                <View style={styles.hintSinFotoPill}>
                  <MaterialCommunityIcons
                    name="image-plus"
                    size={22}
                    color="rgba(255,255,255,0.9)"
                  />
                  <Text style={styles.hintSinFotoTexto}>
                    Tocá para elegir una foto
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* ACCIONES DIRECTAS DE FOTO */}
        <View style={styles.filaAccionesFoto}>
          <TouchableOpacity
            style={styles.btnAccionFoto}
            onPress={elegirDeGaleria}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="image-outline"
              size={18}
              color={UI.textPrimary}
            />
            <Text style={styles.textoBtnAccionFoto}>Galería</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnAccionFoto}
            onPress={tomarFoto}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="camera-outline"
              size={18}
              color={UI.textPrimary}
            />
            <Text style={styles.textoBtnAccionFoto}>Cámara</Text>
          </TouchableOpacity>

          {fotoUri && (
            <TouchableOpacity
              style={[styles.btnAccionFoto, styles.btnAccionFotoQuitar]}
              onPress={() => setFotoUri(null)}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name="close-circle-outline"
                size={18}
                color={UI.accentDanger}
              />
              <Text style={styles.textoBtnAccionFotoQuitar}>Quitar</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* SELECTOR DE ESTILO */}
        <View style={styles.selectorEstilos}>
          <TouchableOpacity
            style={[
              styles.btnEstilo,
              estilo === "clasico" && styles.btnEstiloActivo,
            ]}
            onPress={() => setEstilo("clasico")}
          >
            <Text
              style={[
                styles.textoBtnEstilo,
                estilo === "clasico" && styles.textoBtnEstiloActivo,
              ]}
            >
              Estilo Clásico
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.btnEstilo,
              estilo === "neon" && styles.btnEstiloActivo,
            ]}
            onPress={() => setEstilo("neon")}
          >
            <Text
              style={[
                styles.textoBtnEstilo,
                estilo === "neon" && styles.textoBtnEstiloActivo,
              ]}
            >
              Estilo Neón
            </Text>
          </TouchableOpacity>
        </View>

        {/* BOTÓN GUARDAR */}
        <TouchableOpacity
          style={styles.btnGuardar}
          onPress={guardarEnGaleria}
          disabled={guardando}
        >
          <MaterialCommunityIcons name="download" size={20} color="#FFF" />
          <Text style={styles.textoBtnGuardar}>
            {guardando ? "Guardando..." : "Guardar en galería"}
          </Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: UI.bgApp,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 14,
  },
  headerSide: {
    width: 56,
  },
  tituloHeader: { color: UI.textPrimary, fontSize: 16, fontWeight: "700" },
  btnCerrar: { color: UI.textSecondary, fontSize: 15, fontWeight: "600" },
  zonaPreview: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  posterFrame: {
    height: "96%",
    aspectRatio: 9 / 16,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    position: "relative",
  },
  hintSinFotoOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  hintSinFotoPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(18, 18, 22, 0.72)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  hintSinFotoTexto: {
    color: "rgba(255, 255, 255, 0.92)",
    fontSize: 12,
    fontWeight: "600",
  },
  fondoPoster: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  overlayContenedor: {
    flex: 1,
    justifyContent: "space-between",
    padding: 12,
  },
  /* ESTILO CLÁSICO */
  bloqueSuperiorClasico: {
    marginTop: 18,
  },
  tituloClasico: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "900",
    lineHeight: 36,
    letterSpacing: -1,
    textShadowColor: "rgba(0,0,0,0.6)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  filaMetaClasica: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 14,
  },
  metaTexto: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  bloqueInferiorClasico: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 8,
  },
  tablaStats: {
    gap: 6,
  },
  filaStat: {
    flexDirection: "row",
    gap: 18,
  },
  labelStat: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 13,
    fontWeight: "600",
    width: 72,
  },
  valorStat: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  marcaClasica: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 2,
  },
  /* ESTILO NEÓN */
  contenedorNeon: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 6,
    paddingTop: 12,
    paddingBottom: 6,
  },
  bloqueNeonCentro: {
    flex: 1,
    justifyContent: "space-between",
    paddingTop: 8,
    paddingBottom: 110, // Deja aire abajo sobre el cuerpo/pies antes de "Tracker"
  },
  textoNeonGrande: {
    color: "#B4F01E",
    fontSize: 78,
    textAlign: "center",
    letterSpacing: 4,
  },
  textoNeonDato: {
    color: "#B4F01E",
    fontSize: 64,
    textAlign: "center",
    letterSpacing: 3,
  },
  marcaNeon: {
    color: "#B4F01E",
    fontSize: 26,
    letterSpacing: 0.5,
    marginLeft: 4,
  },
  /* CONTROLES INFERIORES */
  filaAccionesFoto: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  btnAccionFoto: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: UI.bgCard,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  btnAccionFotoQuitar: {
    flex: 0.85,
  },
  textoBtnAccionFoto: {
    color: UI.textPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  textoBtnAccionFotoQuitar: {
    color: UI.accentDanger,
    fontSize: 13,
    fontWeight: "600",
  },
  selectorEstilos: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
    marginBottom: 12,
  },
  btnEstilo: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: UI.bgCard,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    alignItems: "center",
  },
  btnEstiloActivo: {
    borderColor: UI.accentPrimary,
    backgroundColor: UI.accentSoft,
  },
  textoBtnEstilo: { color: UI.textSecondary, fontSize: 13, fontWeight: "700" },
  textoBtnEstiloActivo: { color: UI.accentPrimary },
  btnGuardar: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    backgroundColor: UI.accentPrimary,
    paddingVertical: 14,
    borderRadius: 14,
  },
  textoBtnGuardar: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
});
