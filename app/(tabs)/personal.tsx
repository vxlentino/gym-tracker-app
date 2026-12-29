import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { UIPalette } from "../../constants/ui";
import { useTheme } from "../../context/ThemeContext";
import {
  chatearConIA,
  DatosCoachIA,
  MensajeChatIA,
  PlanIAGenerado,
} from "../../utils/iaTracker";

const KEY_ULTIMO_PLAN = "@ultimo_plan_ia";
const KEY_CHAT_PLAN = "@chat_plan_ia";
const KEY_CARPETAS = "@gym_carpetas_v2";
const KEY_CARPETA_IA_ID = "@carpeta_ia_guardada_id";
const KEY_DATOS_COACH = "@datos_coach_ia";

const OBJETIVOS = [
  "Ganar músculo",
  "Definir / Bajar grasa",
  "Fuerza",
  "Recomposición",
];
const NIVELES = ["Principiante", "Intermedio", "Avanzado"];
const DIAS = ["3", "4", "5", "6"];
const EQUIPOS = [
  "Gimnasio completo",
  "Casa con mancuernas",
  "Calistenia / Sin equipo",
];

const SUGERENCIAS_CHAT = [
  "Armame un plan de entrenamiento",
  "Armame un plan de alimentación",
  "Cambiame un ejercicio de mi rutina",
  "Tengo una duda sobre macros",
];

const DATOS_COACH_INICIALES: DatosCoachIA = {
  objetivo: "",
  nivel: "",
  diasSemana: "",
  equipamiento: "",
  edad: "",
  pesoKg: "",
  alturaCm: "",
  condicionesSalud: "",
  restricciones: "",
};

type VistaPersonal = "chat" | "plan";
type SubTabPlan = "entrenamiento" | "alimentacion";

export default function PantallaPersonal() {
  const insets = useSafeAreaInsets();
  const { ui: UI } = useTheme();
  const styles = useMemo(() => createStyles(UI), [UI]);

  const chatScrollRef = useRef<ScrollView | null>(null);

  const [vistaActiva, setVistaActiva] = useState<VistaPersonal>("chat");
  const [subTabPlan, setSubTabPlan] = useState<SubTabPlan>("entrenamiento");
  const [hayPlanNuevo, setHayPlanNuevo] = useState(false);

  const [plan, setPlan] = useState<PlanIAGenerado | null>(null);
  const [mensajesChat, setMensajesChat] = useState<MensajeChatIA[]>([]);
  const [inputChat, setInputChat] = useState("");
  const [enviandoChat, setEnviandoChat] = useState(false);
  const [carpetaGuardadaId, setCarpetaGuardadaId] = useState<string | null>(
    null,
  );

  const [datosCoach, setDatosCoach] = useState<DatosCoachIA>(
    DATOS_COACH_INICIALES,
  );
  const [modalDatosVisible, setModalDatosVisible] = useState(false);
  const [draftDatos, setDraftDatos] = useState<DatosCoachIA>(
    DATOS_COACH_INICIALES,
  );
  const [tecladoVisible, setTecladoVisible] = useState(false);

  const tieneEntrenamiento = Boolean(plan?.entrenamiento?.dias?.length);
  const tieneNutricion = Boolean(plan?.nutricion?.comidas?.length);
  const tieneAlgunPlan = tieneEntrenamiento || tieneNutricion;

  const tieneDatosCargados = useMemo(
    () => Object.values(datosCoach).some((v) => Boolean(v && v.trim() !== "")),
    [datosCoach],
  );

  // Cargar estado inicial desde AsyncStorage
  useEffect(() => {
    const cargarEstadoInicial = async () => {
      try {
        const [planRaw, chatRaw, datosRaw, carpetaIdRaw, carpetasRaw] =
          await Promise.all([
            AsyncStorage.getItem(KEY_ULTIMO_PLAN),
            AsyncStorage.getItem(KEY_CHAT_PLAN),
            AsyncStorage.getItem(KEY_DATOS_COACH),
            AsyncStorage.getItem(KEY_CARPETA_IA_ID),
            AsyncStorage.getItem(KEY_CARPETAS),
          ]);

        if (planRaw) {
          try {
            const parsedPlan = JSON.parse(planRaw) as PlanIAGenerado;
            setPlan(parsedPlan);
            if (
              !parsedPlan?.entrenamiento?.dias?.length &&
              parsedPlan?.nutricion?.comidas?.length
            ) {
              setSubTabPlan("alimentacion");
            }
          } catch {
            // ignorar JSON corrupto
          }
        }

        if (chatRaw) {
          try {
            const parsedChat = JSON.parse(chatRaw);
            if (Array.isArray(parsedChat)) {
              setMensajesChat(parsedChat);
            }
          } catch {
            // ignorar JSON corrupto
          }
        }

        if (datosRaw) {
          try {
            const parsedDatos = JSON.parse(datosRaw);
            setDatosCoach({ ...DATOS_COACH_INICIALES, ...parsedDatos });
          } catch {
            // ignorar JSON corrupto
          }
        }

        if (carpetaIdRaw) {
          const carpetas = carpetasRaw ? JSON.parse(carpetasRaw) : [];
          const sigueExistiendo =
            Array.isArray(carpetas) &&
            carpetas.some((c: any) => c?.id === carpetaIdRaw);
          if (sigueExistiendo) {
            setCarpetaGuardadaId(carpetaIdRaw);
          } else {
            setCarpetaGuardadaId(null);
            await AsyncStorage.removeItem(KEY_CARPETA_IA_ID);
          }
        }
      } catch (error) {
        console.error(error);
      }
    };

    void cargarEstadoInicial();
  }, []);

  // Re-validar si la carpeta guardada sigue existiendo en Rutinas al volver a esta pestaña
  useFocusEffect(
    useCallback(() => {
      const verificarCarpetaEnRutinas = async () => {
        try {
          const [idGuardado, carpetasRaw] = await Promise.all([
            AsyncStorage.getItem(KEY_CARPETA_IA_ID),
            AsyncStorage.getItem(KEY_CARPETAS),
          ]);
          if (!idGuardado) {
            setCarpetaGuardadaId(null);
            return;
          }
          const carpetas = carpetasRaw ? JSON.parse(carpetasRaw) : [];
          const existe =
            Array.isArray(carpetas) &&
            carpetas.some((c: any) => c?.id === idGuardado);
          if (existe) {
            setCarpetaGuardadaId(idGuardado);
          } else {
            setCarpetaGuardadaId(null);
            await AsyncStorage.removeItem(KEY_CARPETA_IA_ID);
          }
        } catch (error) {
          console.error(error);
        }
      };

      void verificarCarpetaEnRutinas();
    }, []),
  );

  // Escuchar teclado para mantener el chat scrolleado al final
  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () => {
      setTecladoVisible(true);
      setTimeout(() => {
        chatScrollRef.current?.scrollToEnd({ animated: true });
      }, 80);
    });
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      setTecladoVisible(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (vistaActiva === "chat" && mensajesChat.length > 0) {
      setTimeout(() => {
        chatScrollRef.current?.scrollToEnd({ animated: true });
      }, 80);
    }
  }, [mensajesChat.length, enviandoChat, vistaActiva]);

  const abrirVista = (vista: VistaPersonal) => {
    if (vista === "plan") {
      Keyboard.dismiss();
      setHayPlanNuevo(false);
      if (
        subTabPlan === "entrenamiento" &&
        !tieneEntrenamiento &&
        tieneNutricion
      ) {
        setSubTabPlan("alimentacion");
      } else if (
        subTabPlan === "alimentacion" &&
        !tieneNutricion &&
        tieneEntrenamiento
      ) {
        setSubTabPlan("entrenamiento");
      }
    }
    setVistaActiva(vista);
  };

  const abrirModalDatos = () => {
    Keyboard.dismiss();
    setDraftDatos({ ...datosCoach });
    setModalDatosVisible(true);
  };

  const guardarDatosCoach = async () => {
    try {
      setDatosCoach(draftDatos);
      await AsyncStorage.setItem(KEY_DATOS_COACH, JSON.stringify(draftDatos));
      setModalDatosVisible(false);
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "No se pudieron guardar tus datos.");
    }
  };

  const confirmarLimpiarChat = () => {
    if (mensajesChat.length === 0) return;

    Alert.alert(
      "Reiniciar chat",
      "Se va a borrar el historial de mensajes, pero tu plan guardado en Mi Plan se mantiene intacto.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Reiniciar",
          style: "destructive",
          onPress: async () => {
            try {
              setMensajesChat([]);
              await AsyncStorage.removeItem(KEY_CHAT_PLAN);
            } catch (error) {
              console.error(error);
            }
          },
        },
      ],
    );
  };

  const guardarEnRutinas = async (
    planObjetivo: PlanIAGenerado | null = plan,
    silencioso: boolean = false,
  ): Promise<boolean> => {
    const dias = planObjetivo?.entrenamiento?.dias;
    if (!dias || dias.length === 0) return false;

    try {
      const rawCarpetas = await AsyncStorage.getItem(KEY_CARPETAS);
      const carpetasActuales = rawCarpetas ? JSON.parse(rawCarpetas) : [];

      // En modo automático silencioso, SOLO actualizamos si ya existía carpeta guardada en Rutinas
      if (silencioso) {
        if (!carpetaGuardadaId) return false;
        const sigueExistiendo =
          Array.isArray(carpetasActuales) &&
          carpetasActuales.some((c: any) => c?.id === carpetaGuardadaId);
        if (!sigueExistiendo) {
          setCarpetaGuardadaId(null);
          await AsyncStorage.removeItem(KEY_CARPETA_IA_ID);
          return false;
        }
      }

      const nombresRutinas: string[] = [];

      for (const dia of dias) {
        const nombreUnico = `${dia.nombreDia} (IA)`;
        nombresRutinas.push(nombreUnico);

        const ejerciciosFormateados = (dia.ejercicios ?? []).map((ej, idx) => ({
          id: `${Date.now()}_${idx}`,
          nombre: ej.nombre,
          descanso: ej.descansoSeg || 150,
          originalId: "",
          notas: `${ej.series} × ${ej.reps}${ej.nota ? ` • ${ej.nota}` : ""}`,
          series: Array.from({ length: Math.max(1, ej.series || 3) }).map(
            (_, sIdx) => ({
              id: `${Date.now()}_${idx}_s${sIdx}`,
              kg: "",
              reps: "",
              completada: false,
            }),
          ),
        }));

        await AsyncStorage.setItem(
          `@rutina_${nombreUnico}`,
          JSON.stringify(ejerciciosFormateados),
        );
      }

      const idFinal = carpetaGuardadaId || `ia_${Date.now()}`;
      const carpetaActualizada = {
        id: idFinal,
        nombre: planObjetivo?.entrenamiento?.nombreCarpeta || "Plan IA",
        rutinas: nombresRutinas,
        expandida: true,
      };

      const yaExiste =
        Array.isArray(carpetasActuales) &&
        carpetasActuales.some((c: any) => c?.id === idFinal);
      const nuevasCarpetas = yaExiste
        ? carpetasActuales.map((c: any) =>
            c?.id === idFinal ? carpetaActualizada : c,
          )
        : [carpetaActualizada, ...carpetasActuales];

      await AsyncStorage.setItem(KEY_CARPETAS, JSON.stringify(nuevasCarpetas));
      await AsyncStorage.setItem(KEY_CARPETA_IA_ID, idFinal);
      setCarpetaGuardadaId(idFinal);

      if (!silencioso) {
        Alert.alert(
          yaExiste ? "Rutinas sincronizadas" : "¡Guardado en Rutinas!",
          yaExiste
            ? `Se actualizó la carpeta "${carpetaActualizada.nombre}" en tu pestaña Rutinas.`
            : `Tu carpeta "${carpetaActualizada.nombre}" quedó lista en Rutinas. Si después ajustás el plan con la IA, se sincroniza sola.`,
        );
      }
      return true;
    } catch (error) {
      console.error(error);
      if (!silencioso) {
        Alert.alert("Error", "No se pudo guardar el plan en Rutinas.");
      }
      return false;
    }
  };

  const enviarMensaje = async (textoForzado?: string) => {
    const texto = (textoForzado ?? inputChat).trim();
    if (!texto || enviandoChat) return;

    const historialPrevio = mensajesChat;
    const nuevoHistorialUser: MensajeChatIA[] = [
      ...historialPrevio,
      { role: "user", text: texto },
    ];

    setMensajesChat(nuevoHistorialUser);
    if (!textoForzado) setInputChat("");
    setEnviandoChat(true);

    try {
      const resultado = await chatearConIA(
        plan,
        tieneDatosCargados ? datosCoach : null,
        historialPrevio,
        texto,
      );

      let marcoPlanActualizado = false;

      if (resultado.huboCambio && resultado.planActualizado) {
        const planNuevo = resultado.planActualizado;
        setPlan(planNuevo);
        await AsyncStorage.setItem(KEY_ULTIMO_PLAN, JSON.stringify(planNuevo));

        setHayPlanNuevo(true);
        marcoPlanActualizado = true;

        // Seleccionar automáticamente la sub-pestaña relevante si es un plan parcial
        const nuevoTieneEntreno = Boolean(
          planNuevo?.entrenamiento?.dias?.length,
        );
        const nuevoTieneNutri = Boolean(planNuevo?.nutricion?.comidas?.length);
        if (nuevoTieneEntreno && !nuevoTieneNutri) {
          setSubTabPlan("entrenamiento");
        } else if (nuevoTieneNutri && !nuevoTieneEntreno) {
          setSubTabPlan("alimentacion");
        }

        // IMPORTANTE: solo actualizar Rutinas si YA existía una carpeta guardada antes
        if (carpetaGuardadaId && nuevoTieneEntreno) {
          await guardarEnRutinas(planNuevo, true);
        }
      }

      const historialFinal: MensajeChatIA[] = [
        ...nuevoHistorialUser,
        {
          role: "model",
          text: resultado.respuesta,
          planActualizado: marcoPlanActualizado,
        },
      ];

      setMensajesChat(historialFinal);
      await AsyncStorage.setItem(KEY_CHAT_PLAN, JSON.stringify(historialFinal));
    } catch (error: any) {
      // Revertir burbuja fallida y devolver el texto al input para reintentar fácil
      setMensajesChat(historialPrevio);
      if (!textoForzado) setInputChat(texto);
      Alert.alert(
        "No se pudo responder",
        error?.message ||
          "Ocurrió un error al consultar la IA. Revisá tu conexión e intentá de nuevo.",
      );
    } finally {
      setEnviandoChat(false);
    }
  };

  const irAlChatConPrompt = (promptSugerido?: string) => {
    setVistaActiva("chat");
    if (promptSugerido) {
      setInputChat(promptSugerido);
    }
  };

  const toggleValorDraft = (
    campo: "objetivo" | "nivel" | "diasSemana" | "equipamiento",
    valor: string,
  ) => {
    setDraftDatos((prev) => ({
      ...prev,
      [campo]: prev[campo] === valor ? "" : valor,
    }));
  };

  return (
    <View style={[styles.root, { paddingTop: Math.max(insets.top, 16) }]}>
      {/* HEADER COMPACTO */}
      <View style={styles.header}>
        <View style={styles.segmentedControl}>
          <TouchableOpacity
            style={[
              styles.segmentedBtn,
              vistaActiva === "chat" && styles.segmentedBtnActivo,
            ]}
            onPress={() => abrirVista("chat")}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="chat-processing-outline"
              size={15}
              color={vistaActiva === "chat" ? "#FFFFFF" : UI.textSecondary}
            />
            <Text
              style={[
                styles.segmentedText,
                vistaActiva === "chat" && styles.segmentedTextActivo,
              ]}
            >
              Chat
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentedBtn,
              vistaActiva === "plan" && styles.segmentedBtnActivo,
            ]}
            onPress={() => abrirVista("plan")}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="clipboard-text-outline"
              size={15}
              color={vistaActiva === "plan" ? "#FFFFFF" : UI.textSecondary}
            />
            <Text
              style={[
                styles.segmentedText,
                vistaActiva === "plan" && styles.segmentedTextActivo,
              ]}
            >
              Mi Plan
            </Text>
            {hayPlanNuevo && <View style={styles.puntoIndicador} />}
          </TouchableOpacity>
        </View>

        <View style={styles.headerAcciones}>
          <TouchableOpacity
            style={[
              styles.btnIconoHeader,
              tieneDatosCargados && styles.btnIconoHeaderActivo,
            ]}
            onPress={abrirModalDatos}
            accessibilityLabel="Mis datos físicos"
          >
            <MaterialCommunityIcons
              name="account-edit-outline"
              size={20}
              color={tieneDatosCargados ? UI.accentPrimary : UI.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.btnIconoHeader,
              mensajesChat.length === 0 && styles.btnIconoHeaderDisabled,
            ]}
            onPress={confirmarLimpiarChat}
            disabled={mensajesChat.length === 0}
            accessibilityLabel="Reiniciar chat"
          >
            <MaterialCommunityIcons
              name="trash-can-outline"
              size={19}
              color={
                mensajesChat.length === 0 ? UI.textMuted : UI.textSecondary
              }
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* VISTA 1: CHAT PANTALLA COMPLETA */}
      {vistaActiva === "chat" ? (
        <KeyboardAvoidingView
          style={styles.chatContainer}
          behavior="padding"
          keyboardVerticalOffset={0}
        >
          <ScrollView
            ref={chatScrollRef}
            style={styles.chatScroll}
            contentContainerStyle={[
              styles.chatScrollContent,
              mensajesChat.length === 0 &&
                !enviandoChat &&
                styles.chatScrollEmpty,
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {mensajesChat.length === 0 && !enviandoChat ? (
              <View style={styles.emptyChatBox}>
                <View style={styles.emptyIconBadge}>
                  <MaterialCommunityIcons
                    name="creation"
                    size={28}
                    color={UI.accentPrimary}
                  />
                </View>
                <Text style={styles.emptyChatTitle}>Coach</Text>
                <Text style={styles.emptyChatSubtitle}>
                  Entrenamiento y nutrición basados en evidencia científica.
                  Pedime un plan, ajustá tu rutina o sacate cualquier duda.
                </Text>

                {!tieneDatosCargados && (
                  <TouchableOpacity
                    style={styles.pillCompletarDatos}
                    onPress={abrirModalDatos}
                    activeOpacity={0.8}
                  >
                    <MaterialCommunityIcons
                      name="account-edit-outline"
                      size={15}
                      color={UI.accentPrimary}
                    />
                    <Text style={styles.textoPillCompletarDatos}>
                      Cargar Mis datos (peso, objetivo, lesiones)
                    </Text>
                  </TouchableOpacity>
                )}

                <View style={styles.sugerenciasGrid}>
                  {SUGERENCIAS_CHAT.map((sugerencia) => (
                    <TouchableOpacity
                      key={sugerencia}
                      style={styles.chipSugerencia}
                      onPress={() => void enviarMensaje(sugerencia)}
                      activeOpacity={0.75}
                    >
                      <Text style={styles.textoChipSugerencia}>
                        {sugerencia}
                      </Text>
                      <MaterialCommunityIcons
                        name="arrow-top-right"
                        size={15}
                        color={UI.textMuted}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : (
              <View style={styles.listaMensajes}>
                {mensajesChat.map((m, idx) => {
                  const esUser = m.role === "user";
                  return (
                    <View
                      key={idx}
                      style={[
                        styles.bloqueMensaje,
                        esUser
                          ? styles.bloqueMensajeUser
                          : styles.bloqueMensajeIA,
                      ]}
                    >
                      <View
                        style={[
                          styles.burbujaChat,
                          esUser ? styles.burbujaUser : styles.burbujaIA,
                        ]}
                      >
                        <Text
                          style={[
                            styles.textoBurbuja,
                            !esUser && styles.textoBurbujaIA,
                          ]}
                        >
                          {m.text}
                        </Text>
                      </View>

                      {!esUser && m.planActualizado && (
                        <TouchableOpacity
                          style={styles.tarjetaPlanActualizado}
                          onPress={() => abrirVista("plan")}
                          activeOpacity={0.8}
                        >
                          <View style={styles.iconoPlanActualizado}>
                            <MaterialCommunityIcons
                              name="check-circle-outline"
                              size={17}
                              color={UI.accentPrimary}
                            />
                          </View>
                          <Text style={styles.textoPlanActualizado}>
                            Plan actualizado · Ver en Mi Plan
                          </Text>
                          <MaterialCommunityIcons
                            name="chevron-right"
                            size={18}
                            color={UI.accentPrimary}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                })}

                {enviandoChat && (
                  <View style={[styles.bloqueMensaje, styles.bloqueMensajeIA]}>
                    <View
                      style={[
                        styles.burbujaChat,
                        styles.burbujaIA,
                        styles.burbujaCargando,
                      ]}
                    >
                      <ActivityIndicator
                        size="small"
                        color={UI.accentPrimary}
                      />
                      <Text style={styles.textoCargando}>Pensando...</Text>
                    </View>
                  </View>
                )}
              </View>
            )}
          </ScrollView>

          {/* BARRA DE ESCRITURA FIJA ABAJO */}
          <View
            style={[
              styles.composerWrapper,
              { paddingBottom: tecladoVisible ? 6 : 10 },
            ]}
          >
            <View style={styles.composerBox}>
              <TextInput
                style={styles.inputChat}
                placeholder="Preguntá o pedí un cambio en tu plan..."
                placeholderTextColor={UI.textMuted}
                value={inputChat}
                onChangeText={setInputChat}
                multiline
                maxLength={1200}
                editable={!enviandoChat}
              />
              <TouchableOpacity
                style={[
                  styles.btnEnviarChat,
                  (!inputChat.trim() || enviandoChat) &&
                    styles.btnEnviarChatDisabled,
                ]}
                onPress={() => void enviarMensaje()}
                disabled={!inputChat.trim() || enviandoChat}
                accessibilityLabel="Enviar mensaje"
              >
                {enviandoChat ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <MaterialCommunityIcons
                    name="arrow-up"
                    size={20}
                    color="#FFFFFF"
                  />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      ) : (
        /* VISTA 2: MI PLAN */
        <ScrollView
          style={styles.planScroll}
          contentContainerStyle={styles.planScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {!tieneAlgunPlan ? (
            <View style={styles.emptyPlanCard}>
              <View style={styles.emptyIconBadge}>
                <MaterialCommunityIcons
                  name="clipboard-text-outline"
                  size={28}
                  color={UI.accentPrimary}
                />
              </View>
              <Text style={styles.emptyPlanTitle}>
                Todavía no tenés un plan guardado
              </Text>
              <Text style={styles.emptyPlanSubtitle}>
                Chateá con el Coach IA para armar tu rutina de entrenamiento, tu
                plan de alimentación o ambos según tus objetivos.
              </Text>
              <TouchableOpacity
                style={styles.btnPrimarioFull}
                onPress={() => irAlChatConPrompt()}
                activeOpacity={0.85}
              >
                <MaterialCommunityIcons
                  name="chat-processing-outline"
                  size={18}
                  color="#FFFFFF"
                />
                <Text style={styles.textoBtnPrimarioFull}>
                  Ir al Chat para armar mi plan
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ gap: 16 }}>
              {/* ESTRATEGIA GENERAL */}
              {Boolean(plan?.resumen?.trim()) && (
                <View style={styles.card}>
                  <Text style={styles.seccionTitulo}>Estrategia general</Text>
                  <Text style={styles.textoBody}>{plan?.resumen}</Text>
                </View>
              )}

              {/* SUB-SELECTOR ENTRENAMIENTO / ALIMENTACIÓN */}
              <View style={styles.subSelector}>
                <TouchableOpacity
                  style={[
                    styles.subSelectorBtn,
                    subTabPlan === "entrenamiento" &&
                      styles.subSelectorBtnActivo,
                  ]}
                  onPress={() => setSubTabPlan("entrenamiento")}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons
                    name="dumbbell"
                    size={16}
                    color={
                      subTabPlan === "entrenamiento"
                        ? "#FFFFFF"
                        : UI.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.subSelectorText,
                      subTabPlan === "entrenamiento" &&
                        styles.subSelectorTextActivo,
                    ]}
                  >
                    Entrenamiento
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.subSelectorBtn,
                    subTabPlan === "alimentacion" &&
                      styles.subSelectorBtnActivo,
                  ]}
                  onPress={() => setSubTabPlan("alimentacion")}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons
                    name="food-apple-outline"
                    size={16}
                    color={
                      subTabPlan === "alimentacion"
                        ? "#FFFFFF"
                        : UI.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.subSelectorText,
                      subTabPlan === "alimentacion" &&
                        styles.subSelectorTextActivo,
                    ]}
                  >
                    Alimentación
                  </Text>
                </TouchableOpacity>
              </View>

              {/* CONTENIDO SUB-TAB ENTRENAMIENTO */}
              {subTabPlan === "entrenamiento" &&
                (tieneEntrenamiento && plan?.entrenamiento ? (
                  <View style={styles.card}>
                    <View style={styles.headerPlanEntreno}>
                      <Text style={styles.tituloCarpetaEntreno}>
                        {plan.entrenamiento.nombreCarpeta || "Plan IA"}
                      </Text>

                      {carpetaGuardadaId ? (
                        <View style={styles.filaEstadoRutinas}>
                          <View style={styles.badgeGuardadoRutinas}>
                            <MaterialCommunityIcons
                              name="check"
                              size={14}
                              color={UI.accentSuccess}
                            />
                            <Text style={styles.textoGuardadoRutinas}>
                              Guardado en Rutinas
                            </Text>
                          </View>
                          <TouchableOpacity
                            style={styles.btnResincronizar}
                            onPress={() => void guardarEnRutinas()}
                            activeOpacity={0.8}
                          >
                            <MaterialCommunityIcons
                              name="sync"
                              size={15}
                              color={UI.accentPrimary}
                            />
                            <Text style={styles.textoBtnResincronizar}>
                              Sincronizar
                            </Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.btnGuardarRutinas}
                          onPress={() => void guardarEnRutinas()}
                          activeOpacity={0.85}
                        >
                          <MaterialCommunityIcons
                            name="folder-plus-outline"
                            size={16}
                            color="#FFFFFF"
                          />
                          <Text style={styles.textoGuardarRutinas}>
                            Guardar en Rutinas
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    {Boolean(plan.entrenamiento.porQueRutina?.trim()) && (
                      <View style={styles.cajaCiencia}>
                        <Text style={styles.tituloCiencia}>
                          Fundamentación científica
                        </Text>
                        <Text style={styles.textoCiencia}>
                          {plan.entrenamiento.porQueRutina}
                        </Text>
                      </View>
                    )}

                    {(plan.entrenamiento.dias ?? []).map((dia, i) => (
                      <View key={i} style={styles.bloqueDia}>
                        <Text style={styles.nombreDia}>{dia.nombreDia}</Text>
                        {Boolean(dia.enfoque?.trim()) && (
                          <Text style={styles.enfoqueDia}>{dia.enfoque}</Text>
                        )}
                        {(dia.ejercicios ?? []).map((ej, j) => (
                          <View key={j} style={styles.itemEjercicio}>
                            <Text style={styles.filaEj}>
                              • {ej.nombre} — {ej.series} × {ej.reps} (
                              {ej.descansoSeg}s)
                            </Text>
                            {Boolean(ej.nota?.trim()) && (
                              <Text style={styles.notaEj}>{ej.nota}</Text>
                            )}
                          </View>
                        ))}
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.emptySeccionCard}>
                    <MaterialCommunityIcons
                      name="dumbbell"
                      size={26}
                      color={UI.textMuted}
                    />
                    <Text style={styles.emptySeccionTitulo}>
                      Sin plan de entrenamiento todavía
                    </Text>
                    <Text style={styles.emptySeccionTexto}>
                      Pedile al Coach en el Chat que arme tu rutina y se guarda
                      acá automáticamente.
                    </Text>
                    <TouchableOpacity
                      style={styles.btnSecundarioSeccion}
                      onPress={() =>
                        irAlChatConPrompt("Armame un plan de entrenamiento")
                      }
                    >
                      <Text style={styles.textoBtnSecundarioSeccion}>
                        Pedir entrenamiento en el Chat
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}

              {/* CONTENIDO SUB-TAB ALIMENTACIÓN */}
              {subTabPlan === "alimentacion" &&
                (tieneNutricion && plan?.nutricion ? (
                  <View style={styles.card}>
                    <Text style={styles.seccionTitulo}>Plan Nutricional</Text>
                    <View style={styles.filaMacros}>
                      <View style={styles.macroBox}>
                        <Text
                          style={[
                            styles.macroValor,
                            { color: UI.accentPrimary },
                          ]}
                        >
                          {plan.nutricion.caloriasObjetivo ?? 0}
                        </Text>
                        <Text style={styles.macroLabel}>KCAL</Text>
                      </View>
                      <View style={styles.macroBox}>
                        <Text style={styles.macroValor}>
                          {plan.nutricion.proteinaG ?? 0}g
                        </Text>
                        <Text style={styles.macroLabel}>PROT</Text>
                      </View>
                      <View style={styles.macroBox}>
                        <Text style={styles.macroValor}>
                          {plan.nutricion.carbohidratosG ?? 0}g
                        </Text>
                        <Text style={styles.macroLabel}>CARBS</Text>
                      </View>
                      <View style={styles.macroBox}>
                        <Text style={styles.macroValor}>
                          {plan.nutricion.grasasG ?? 0}g
                        </Text>
                        <Text style={styles.macroLabel}>GRASAS</Text>
                      </View>
                    </View>

                    {Boolean(plan.nutricion.porQueMacros?.trim()) && (
                      <View style={styles.cajaCiencia}>
                        <Text style={styles.tituloCiencia}>
                          ¿Por qué estos macros?
                        </Text>
                        <Text style={styles.textoCiencia}>
                          {plan.nutricion.porQueMacros}
                        </Text>
                      </View>
                    )}

                    {(plan.nutricion.comidas ?? []).map((c, i) => (
                      <View key={i} style={styles.itemComida}>
                        <Text style={styles.nombreComida}>{c.nombre}</Text>
                        {Boolean(c.opcion1?.trim()) && (
                          <Text style={styles.textoOpcionComida}>
                            <Text style={styles.badgeOpcion}>Opción 1: </Text>
                            {c.opcion1}
                          </Text>
                        )}
                        {Boolean(c.opcion2?.trim()) && (
                          <Text
                            style={[styles.textoOpcionComida, { marginTop: 6 }]}
                          >
                            <Text style={styles.badgeOpcion}>Opción 2: </Text>
                            {c.opcion2}
                          </Text>
                        )}
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.emptySeccionCard}>
                    <MaterialCommunityIcons
                      name="food-apple-outline"
                      size={26}
                      color={UI.textMuted}
                    />
                    <Text style={styles.emptySeccionTitulo}>
                      Sin plan de alimentación todavía
                    </Text>
                    <Text style={styles.emptySeccionTexto}>
                      Pedile al Coach en el Chat un plan de comidas con macros y
                      opciones simples.
                    </Text>
                    <TouchableOpacity
                      style={styles.btnSecundarioSeccion}
                      onPress={() =>
                        irAlChatConPrompt("Armame un plan de alimentación")
                      }
                    >
                      <Text style={styles.textoBtnSecundarioSeccion}>
                        Pedir alimentación en el Chat
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}
            </View>
          )}
        </ScrollView>
      )}

      {/* MODAL: MIS DATOS FÍSICOS */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalDatosVisible}
        onRequestClose={() => setModalDatosVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.backdropModal}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View
            style={[
              styles.sheetModal,
              { paddingBottom: Math.max(insets.bottom, 16) + 12 },
            ]}
          >
            <View style={styles.handleSheet} />
            <View style={styles.headerModal}>
              <Text style={styles.tituloModal}>Mis datos</Text>
              <TouchableOpacity
                onPress={() => setModalDatosVisible(false)}
                style={styles.btnCerrarModal}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={20}
                  color={UI.textSecondary}
                />
              </TouchableOpacity>
            </View>
            <Text style={styles.subtituloModal}>
              La IA usa estos datos automáticamente cada vez que chateás para
              armar o ajustar tu plan.
            </Text>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 20 }}
            >
              <Text style={styles.label}>Objetivo</Text>
              <View style={styles.filaChips}>
                {OBJETIVOS.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.chip,
                      draftDatos.objetivo === item && styles.chipActivo,
                    ]}
                    onPress={() => toggleValorDraft("objetivo", item)}
                  >
                    <Text
                      style={[
                        styles.textoChip,
                        draftDatos.objetivo === item && styles.textoChipActivo,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Nivel</Text>
              <View style={styles.filaChips}>
                {NIVELES.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.chip,
                      draftDatos.nivel === item && styles.chipActivo,
                    ]}
                    onPress={() => toggleValorDraft("nivel", item)}
                  >
                    <Text
                      style={[
                        styles.textoChip,
                        draftDatos.nivel === item && styles.textoChipActivo,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Días disponibles por semana</Text>
              <View style={styles.filaChips}>
                {DIAS.map((d) => (
                  <TouchableOpacity
                    key={d}
                    style={[
                      styles.chip,
                      draftDatos.diasSemana === d && styles.chipActivo,
                    ]}
                    onPress={() => toggleValorDraft("diasSemana", d)}
                  >
                    <Text
                      style={[
                        styles.textoChip,
                        draftDatos.diasSemana === d && styles.textoChipActivo,
                      ]}
                    >
                      {d} días
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Equipamiento</Text>
              <View style={styles.filaChips}>
                {EQUIPOS.map((eq) => (
                  <TouchableOpacity
                    key={eq}
                    style={[
                      styles.chip,
                      draftDatos.equipamiento === eq && styles.chipActivo,
                    ]}
                    onPress={() => toggleValorDraft("equipamiento", eq)}
                  >
                    <Text
                      style={[
                        styles.textoChip,
                        draftDatos.equipamiento === eq &&
                          styles.textoChipActivo,
                      ]}
                    >
                      {eq}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Edad, peso y altura</Text>
              <View style={styles.filaInputs}>
                <TextInput
                  style={styles.inputMini}
                  placeholder="Edad"
                  placeholderTextColor={UI.textMuted}
                  keyboardType="numeric"
                  value={draftDatos.edad}
                  onChangeText={(v) =>
                    setDraftDatos((prev) => ({ ...prev, edad: v }))
                  }
                />
                <TextInput
                  style={styles.inputMini}
                  placeholder="Peso (kg)"
                  placeholderTextColor={UI.textMuted}
                  keyboardType="numeric"
                  value={draftDatos.pesoKg}
                  onChangeText={(v) =>
                    setDraftDatos((prev) => ({ ...prev, pesoKg: v }))
                  }
                />
                <TextInput
                  style={styles.inputMini}
                  placeholder="Altura (cm)"
                  placeholderTextColor={UI.textMuted}
                  keyboardType="numeric"
                  value={draftDatos.alturaCm}
                  onChangeText={(v) =>
                    setDraftDatos((prev) => ({ ...prev, alturaCm: v }))
                  }
                />
              </View>

              <Text style={styles.label}>
                Lesiones, alergias o condiciones de salud
              </Text>
              <TextInput
                style={styles.inputArea}
                placeholder="Ej: dolor de hombro, celiaquía, intolerancia a la lactosa..."
                placeholderTextColor={UI.textMuted}
                multiline
                value={draftDatos.condicionesSalud}
                onChangeText={(v) =>
                  setDraftDatos((prev) => ({ ...prev, condicionesSalud: v }))
                }
              />

              <Text style={styles.label}>
                Restricciones o preferencias de comidas
              </Text>
              <TextInput
                style={styles.inputArea}
                placeholder="Ej: no como pescado, comidas rápidas y económicas..."
                placeholderTextColor={UI.textMuted}
                multiline
                value={draftDatos.restricciones}
                onChangeText={(v) =>
                  setDraftDatos((prev) => ({ ...prev, restricciones: v }))
                }
              />
            </ScrollView>

            <View style={styles.filaBotonesModal}>
              <TouchableOpacity
                style={styles.btnSecundarioModal}
                onPress={() => setModalDatosVisible(false)}
              >
                <Text style={styles.textoBtnSecundarioModal}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnPrimarioModal}
                onPress={() => void guardarDatosCoach()}
              >
                <Text style={styles.textoBtnPrimarioModal}>Guardar datos</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const createStyles = (UI: UIPalette) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: UI.bgApp,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingBottom: 12,
      gap: 10,
      borderBottomWidth: 1,
      borderBottomColor: UI.borderSubtle,
    },
    segmentedControl: {
      flex: 1,
      flexDirection: "row",
      backgroundColor: UI.bgInput,
      borderRadius: 12,
      padding: 3,
      borderWidth: 1,
      borderColor: UI.borderSubtle,
    },
    segmentedBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 8,
      borderRadius: 9,
    },
    segmentedBtnActivo: {
      backgroundColor: UI.accentPrimary,
    },
    segmentedText: {
      color: UI.textSecondary,
      fontSize: 13,
      fontWeight: "700",
    },
    segmentedTextActivo: {
      color: "#FFFFFF",
    },
    puntoIndicador: {
      width: 7,
      height: 7,
      borderRadius: 3.5,
      backgroundColor: UI.accentSuccess,
      marginLeft: 2,
    },
    headerAcciones: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    btnIconoHeader: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: UI.bgCard,
      borderWidth: 1,
      borderColor: UI.borderSubtle,
      justifyContent: "center",
      alignItems: "center",
    },
    btnIconoHeaderActivo: {
      backgroundColor: UI.accentSoft,
      borderColor: UI.accentPrimary,
    },
    btnIconoHeaderDisabled: {
      opacity: 0.45,
    },

    // CHAT
    chatContainer: {
      flex: 1,
    },
    chatScroll: {
      flex: 1,
    },
    chatScrollContent: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 16,
    },
    chatScrollEmpty: {
      flexGrow: 1,
      justifyContent: "center",
    },
    emptyChatBox: {
      alignItems: "center",
      paddingHorizontal: 8,
    },
    emptyIconBadge: {
      width: 56,
      height: 56,
      borderRadius: 18,
      backgroundColor: UI.accentSoft,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 14,
    },
    emptyChatTitle: {
      color: UI.textPrimary,
      fontSize: 21,
      fontWeight: "800",
      marginBottom: 6,
      textAlign: "center",
    },
    emptyChatSubtitle: {
      color: UI.textSecondary,
      fontSize: 13,
      lineHeight: 20,
      textAlign: "center",
      maxWidth: 310,
      marginBottom: 16,
    },
    pillCompletarDatos: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: UI.accentSoft,
      borderWidth: 1,
      borderColor: UI.accentPrimary,
      marginBottom: 22,
    },
    textoPillCompletarDatos: {
      color: UI.accentPrimary,
      fontSize: 12,
      fontWeight: "700",
    },
    sugerenciasGrid: {
      width: "100%",
      gap: 10,
    },
    chipSugerencia: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: UI.bgCard,
      borderWidth: 1,
      borderColor: UI.borderSubtle,
      borderRadius: 14,
      paddingVertical: 13,
      paddingHorizontal: 15,
    },
    textoChipSugerencia: {
      color: UI.textPrimary,
      fontSize: 13,
      fontWeight: "600",
      flex: 1,
      marginRight: 8,
    },
    listaMensajes: {
      gap: 12,
    },
    bloqueMensaje: {
      maxWidth: "88%",
    },
    bloqueMensajeUser: {
      alignSelf: "flex-end",
      alignItems: "flex-end",
    },
    bloqueMensajeIA: {
      alignSelf: "flex-start",
      alignItems: "flex-start",
    },
    burbujaChat: {
      paddingHorizontal: 14,
      paddingVertical: 11,
      borderRadius: 16,
    },
    burbujaUser: {
      backgroundColor: UI.accentPrimary,
      borderBottomRightRadius: 4,
    },
    burbujaIA: {
      backgroundColor: UI.bgCard,
      borderWidth: 1,
      borderColor: UI.borderSubtle,
      borderBottomLeftRadius: 4,
    },
    burbujaCargando: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    textoBurbuja: {
      color: "#FFFFFF",
      fontSize: 14,
      lineHeight: 20,
    },
    textoBurbujaIA: {
      color: UI.textPrimary,
    },
    textoCargando: {
      color: UI.textSecondary,
      fontSize: 13,
      fontWeight: "600",
    },
    tarjetaPlanActualizado: {
      marginTop: 8,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: UI.accentSoft,
      borderWidth: 1,
      borderColor: UI.accentPrimary,
      borderRadius: 12,
      paddingVertical: 9,
      paddingHorizontal: 12,
    },
    iconoPlanActualizado: {
      justifyContent: "center",
      alignItems: "center",
    },
    textoPlanActualizado: {
      color: UI.accentPrimary,
      fontSize: 12,
      fontWeight: "700",
    },
    composerWrapper: {
      paddingHorizontal: 12,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: UI.borderSubtle,
      backgroundColor: UI.bgApp,
    },
    composerBox: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 8,
      backgroundColor: UI.bgCard,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: UI.borderSubtle,
      paddingLeft: 14,
      paddingRight: 6,
      paddingVertical: 6,
    },
    inputChat: {
      flex: 1,
      color: UI.textPrimary,
      fontSize: 14,
      lineHeight: 20,
      maxHeight: 110,
      paddingVertical: 6,
    },
    btnEnviarChat: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: UI.accentPrimary,
      justifyContent: "center",
      alignItems: "center",
    },
    btnEnviarChatDisabled: {
      opacity: 0.4,
    },

    // MI PLAN
    planScroll: {
      flex: 1,
    },
    planScrollContent: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 40,
    },
    emptyPlanCard: {
      backgroundColor: UI.bgCard,
      borderRadius: 20,
      padding: 24,
      borderWidth: 1,
      borderColor: UI.borderSubtle,
      alignItems: "center",
      marginTop: 24,
    },
    emptyPlanTitle: {
      color: UI.textPrimary,
      fontSize: 18,
      fontWeight: "800",
      textAlign: "center",
      marginBottom: 8,
    },
    emptyPlanSubtitle: {
      color: UI.textSecondary,
      fontSize: 13,
      lineHeight: 20,
      textAlign: "center",
      marginBottom: 20,
    },
    btnPrimarioFull: {
      width: "100%",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: UI.accentPrimary,
      paddingVertical: 14,
      borderRadius: 14,
    },
    textoBtnPrimarioFull: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "700",
    },
    subSelector: {
      flexDirection: "row",
      backgroundColor: UI.bgInput,
      borderRadius: 12,
      padding: 4,
      gap: 6,
      borderWidth: 1,
      borderColor: UI.borderSubtle,
    },
    subSelectorBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 10,
      borderRadius: 9,
    },
    subSelectorBtnActivo: {
      backgroundColor: UI.accentPrimary,
    },
    subSelectorText: {
      color: UI.textSecondary,
      fontSize: 13,
      fontWeight: "700",
    },
    subSelectorTextActivo: {
      color: "#FFFFFF",
    },
    card: {
      backgroundColor: UI.bgCard,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: UI.borderSubtle,
    },
    seccionTitulo: {
      color: UI.textPrimary,
      fontSize: 16,
      fontWeight: "800",
      marginBottom: 10,
    },
    textoBody: {
      color: UI.textSecondary,
      fontSize: 13,
      lineHeight: 20,
    },
    headerPlanEntreno: {
      gap: 10,
      marginBottom: 4,
    },
    tituloCarpetaEntreno: {
      color: UI.textPrimary,
      fontSize: 17,
      fontWeight: "800",
    },
    btnGuardarRutinas: {
      alignSelf: "flex-start",
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: UI.accentPrimary,
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 10,
    },
    textoGuardarRutinas: {
      color: "#FFFFFF",
      fontSize: 13,
      fontWeight: "700",
    },
    filaEstadoRutinas: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 8,
    },
    badgeGuardadoRutinas: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: UI.bgRowCompleted,
      borderWidth: 1,
      borderColor: UI.accentSuccess,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
    },
    textoGuardadoRutinas: {
      color: UI.accentSuccess,
      fontSize: 12,
      fontWeight: "700",
    },
    btnResincronizar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: UI.accentSoft,
      borderWidth: 1,
      borderColor: UI.accentPrimary,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
    },
    textoBtnResincronizar: {
      color: UI.accentPrimary,
      fontSize: 12,
      fontWeight: "700",
    },
    filaMacros: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    macroBox: {
      flex: 1,
      backgroundColor: UI.bgInput,
      borderRadius: 12,
      paddingVertical: 10,
      alignItems: "center",
    },
    macroValor: {
      color: UI.textPrimary,
      fontSize: 15,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    macroLabel: {
      color: UI.textMuted,
      fontSize: 10,
      fontWeight: "700",
      marginTop: 2,
    },
    cajaCiencia: {
      backgroundColor: UI.accentSoft,
      borderLeftWidth: 3,
      borderLeftColor: UI.accentPrimary,
      borderRadius: 10,
      padding: 12,
      marginTop: 10,
      marginBottom: 8,
    },
    tituloCiencia: {
      color: UI.accentPrimary,
      fontSize: 12,
      fontWeight: "800",
      marginBottom: 4,
    },
    textoCiencia: {
      color: UI.textPrimary,
      fontSize: 12,
      lineHeight: 18,
    },
    itemComida: {
      borderTopWidth: 1,
      borderTopColor: UI.borderSubtle,
      paddingTop: 12,
      marginTop: 10,
    },
    nombreComida: {
      color: UI.accentPrimary,
      fontSize: 14,
      fontWeight: "700",
      marginBottom: 4,
    },
    textoOpcionComida: {
      color: UI.textSecondary,
      fontSize: 13,
      lineHeight: 19,
    },
    badgeOpcion: {
      color: UI.textPrimary,
      fontWeight: "700",
    },
    bloqueDia: {
      borderTopWidth: 1,
      borderTopColor: UI.borderSubtle,
      paddingTop: 12,
      marginTop: 12,
    },
    nombreDia: {
      color: UI.accentPrimary,
      fontSize: 14,
      fontWeight: "700",
    },
    enfoqueDia: {
      color: UI.textMuted,
      fontSize: 12,
      marginBottom: 8,
    },
    itemEjercicio: {
      marginBottom: 8,
    },
    filaEj: {
      color: UI.textPrimary,
      fontSize: 13,
      fontWeight: "600",
      lineHeight: 19,
    },
    notaEj: {
      color: UI.textSecondary,
      fontSize: 12,
      marginLeft: 10,
      marginTop: 2,
      lineHeight: 17,
    },
    emptySeccionCard: {
      backgroundColor: UI.bgCard,
      borderRadius: 16,
      padding: 24,
      borderWidth: 1,
      borderColor: UI.borderSubtle,
      alignItems: "center",
      gap: 8,
    },
    emptySeccionTitulo: {
      color: UI.textPrimary,
      fontSize: 15,
      fontWeight: "700",
      textAlign: "center",
    },
    emptySeccionTexto: {
      color: UI.textSecondary,
      fontSize: 13,
      lineHeight: 19,
      textAlign: "center",
      marginBottom: 8,
    },
    btnSecundarioSeccion: {
      backgroundColor: UI.accentSoft,
      borderWidth: 1,
      borderColor: UI.accentPrimary,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 10,
    },
    textoBtnSecundarioSeccion: {
      color: UI.accentPrimary,
      fontSize: 13,
      fontWeight: "700",
    },

    // MODAL MIS DATOS
    backdropModal: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: UI.modalBackdrop,
    },
    sheetModal: {
      backgroundColor: UI.bgCard,
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: Platform.OS === "ios" ? 30 : 20,
      maxHeight: "88%",
      borderTopWidth: 1,
      borderTopColor: UI.borderSubtle,
    },
    handleSheet: {
      width: 38,
      height: 4,
      borderRadius: 2,
      backgroundColor: UI.borderSubtle,
      alignSelf: "center",
      marginBottom: 14,
    },
    headerModal: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 6,
    },
    tituloModal: {
      color: UI.textPrimary,
      fontSize: 18,
      fontWeight: "800",
    },
    btnCerrarModal: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: UI.bgInput,
      justifyContent: "center",
      alignItems: "center",
    },
    subtituloModal: {
      color: UI.textSecondary,
      fontSize: 12,
      lineHeight: 18,
      marginBottom: 10,
    },
    label: {
      color: UI.textSecondary,
      fontSize: 12,
      fontWeight: "700",
      marginTop: 12,
      marginBottom: 8,
    },
    filaChips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: UI.bgInput,
      borderWidth: 1,
      borderColor: UI.borderSubtle,
    },
    chipActivo: {
      backgroundColor: UI.accentSoft,
      borderColor: UI.accentPrimary,
    },
    textoChip: {
      color: UI.textSecondary,
      fontSize: 12,
      fontWeight: "600",
    },
    textoChipActivo: {
      color: UI.accentPrimary,
      fontWeight: "700",
    },
    filaInputs: {
      flexDirection: "row",
      gap: 8,
    },
    inputMini: {
      flex: 1,
      backgroundColor: UI.bgInput,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: UI.borderSubtle,
      color: UI.textPrimary,
      paddingHorizontal: 10,
      paddingVertical: 10,
      fontSize: 13,
    },
    inputArea: {
      backgroundColor: UI.bgInput,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: UI.borderSubtle,
      color: UI.textPrimary,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 13,
      minHeight: 54,
      textAlignVertical: "top",
    },
    filaBotonesModal: {
      flexDirection: "row",
      gap: 10,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: UI.borderSubtle,
    },
    btnSecundarioModal: {
      flex: 1,
      backgroundColor: UI.bgInput,
      paddingVertical: 13,
      borderRadius: 12,
      alignItems: "center",
    },
    textoBtnSecundarioModal: {
      color: UI.textSecondary,
      fontSize: 14,
      fontWeight: "600",
    },
    btnPrimarioModal: {
      flex: 1,
      backgroundColor: UI.accentPrimary,
      paddingVertical: 13,
      borderRadius: 12,
      alignItems: "center",
    },
    textoBtnPrimarioModal: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "700",
    },
  });
