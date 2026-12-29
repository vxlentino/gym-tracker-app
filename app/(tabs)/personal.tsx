import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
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
    DatosUsuarioIA,
    generarPlanConIA,
    MensajeChatIA,
    PlanIAGenerado,
} from "../../utils/iaTracker";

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

export default function PantallaPersonal() {
  const insets = useSafeAreaInsets();
  const { ui: UI } = useTheme();
  const styles = useMemo(() => createStyles(UI), [UI]);

  const [tipoPlan, setTipoPlan] = useState<DatosUsuarioIA["tipoPlan"]>("ambos");
  const [objetivo, setObjetivo] = useState(OBJETIVOS[0]);
  const [nivel, setNivel] = useState(NIVELES[1]);
  const [diasSemana, setDiasSemana] = useState("4");
  const [equipamiento, setEquipamiento] = useState(EQUIPOS[0]);
  const [edad, setEdad] = useState("");
  const [pesoKg, setPesoKg] = useState("");
  const [alturaCm, setAlturaCm] = useState("");
  const [condicionesSalud, setCondicionesSalud] = useState("");
  const [restricciones, setRestricciones] = useState("");

  const [cargando, setCargando] = useState(false);
  const [plan, setPlan] = useState<PlanIAGenerado | null>(null);
  const [mostrarForm, setMostrarForm] = useState(true);

  // Estados del chat en tiempo real
  const [mensajesChat, setMensajesChat] = useState<MensajeChatIA[]>([]);
  const [inputChat, setInputChat] = useState("");
  const [enviandoChat, setEnviandoChat] = useState(false);
  const [carpetaGuardadaId, setCarpetaGuardadaId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const cargarUltimoPlan = async () => {
      try {
        const guardado = await AsyncStorage.getItem("@ultimo_plan_ia");
        if (guardado) {
          setPlan(JSON.parse(guardado));
          setMostrarForm(false);
        }
        const chatGuardado = await AsyncStorage.getItem("@chat_plan_ia");
        if (chatGuardado) {
          setMensajesChat(JSON.parse(chatGuardado));
        }
        const idCarpeta = await AsyncStorage.getItem("@carpeta_ia_guardada_id");
        if (idCarpeta) setCarpetaGuardadaId(idCarpeta);
      } catch (e) {
        console.error(e);
      }
    };
    cargarUltimoPlan();
  }, []);

  const pedirPlan = async () => {
    try {
      setCargando(true);
      const resultado = await generarPlanConIA({
        tipoPlan,
        objetivo,
        nivel,
        diasSemana,
        equipamiento,
        edad,
        pesoKg,
        alturaCm,
        condicionesSalud,
        restricciones,
      });
      setPlan(resultado);
      setMensajesChat([]);
      setMostrarForm(false);
      await AsyncStorage.setItem("@ultimo_plan_ia", JSON.stringify(resultado));
      await AsyncStorage.removeItem("@chat_plan_ia");
      setCarpetaGuardadaId(null);
      await AsyncStorage.removeItem("@carpeta_ia_guardada_id");
    } catch (e: any) {
      Alert.alert(
        "No se pudo generar",
        e?.message || "Ocurrió un error al consultar la IA.",
      );
    } finally {
      setCargando(false);
    }
  };

  const enviarMensajeChat = async () => {
    const texto = inputChat.trim();
    if (!texto || !plan || enviandoChat) return;

    const nuevoHistorialUser: MensajeChatIA[] = [
      ...mensajesChat,
      { role: "user", text: texto },
    ];
    setMensajesChat(nuevoHistorialUser);
    setInputChat("");

    try {
      setEnviandoChat(true);
      const resultado = await chatearConIA(plan, mensajesChat, texto);

      let textoFinalIA = resultado.respuesta;

      // Si la IA aplicó un cambio real, actualizamos pantalla, storage y Rutinas
      if (resultado.huboCambio && resultado.planActualizado) {
        setPlan(resultado.planActualizado);
        await AsyncStorage.setItem(
          "@ultimo_plan_ia",
          JSON.stringify(resultado.planActualizado),
        );

        if (carpetaGuardadaId && resultado.planActualizado.entrenamiento) {
          await guardarEnRutinas(resultado.planActualizado, true);
          textoFinalIA += "\n\n✓ Plan y carpeta de Rutinas actualizados.";
        } else {
          textoFinalIA += "\n\n✓ Plan actualizado arriba.";
        }
      }

      const historialFinal: MensajeChatIA[] = [
        ...nuevoHistorialUser,
        { role: "model", text: textoFinalIA },
      ];
      setMensajesChat(historialFinal);
      await AsyncStorage.setItem(
        "@chat_plan_ia",
        JSON.stringify(historialFinal),
      );
    } catch (e: any) {
      Alert.alert(
        "Error en el chat",
        e?.message || "No se pudo responder ahora.",
      );
    } finally {
      setEnviandoChat(false);
    }
  };

  const guardarEnRutinas = async (
    planObjetivo: PlanIAGenerado | null = plan,
    silencioso: boolean = false,
  ) => {
    if (!planObjetivo?.entrenamiento?.dias?.length) return;

    try {
      const rawCarpetas = await AsyncStorage.getItem("@gym_carpetas_v2");
      const carpetasActuales = rawCarpetas ? JSON.parse(rawCarpetas) : [];
      const nombresRutinas: string[] = [];

      for (const dia of planObjetivo.entrenamiento.dias) {
        const nombreUnico = `${dia.nombreDia} (IA)`;
        nombresRutinas.push(nombreUnico);

        const ejerciciosFormateados = dia.ejercicios.map((ej, idx) => ({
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
        nombre: planObjetivo.entrenamiento.nombreCarpeta || "Plan IA",
        rutinas: nombresRutinas,
        expandida: true,
      };

      // Si la carpeta ya existía, la reemplaza; si no, la agrega arriba de todo
      const yaExiste = carpetasActuales.some((c: any) => c.id === idFinal);
      const nuevasCarpetas = yaExiste
        ? carpetasActuales.map((c: any) =>
            c.id === idFinal ? carpetaActualizada : c,
          )
        : [carpetaActualizada, ...carpetasActuales];

      await AsyncStorage.setItem(
        "@gym_carpetas_v2",
        JSON.stringify(nuevasCarpetas),
      );
      await AsyncStorage.setItem("@carpeta_ia_guardada_id", idFinal);
      setCarpetaGuardadaId(idFinal);

      if (!silencioso) {
        Alert.alert(
          "¡Guardado en Rutinas!",
          `Tu carpeta "${carpetaActualizada.nombre}" quedó lista. Si después le pedís cambios a la IA, se actualiza sola.`,
        );
      }
    } catch (e) {
      console.error(e);
      if (!silencioso) {
        Alert.alert("Error", "No se pudo guardar el plan en Rutinas.");
      }
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: UI.bgApp }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}
        contentContainerStyle={{ paddingBottom: 120 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.titulo}>Personal IA</Text>
            <Text style={styles.subtitulo}>
              Planes basados en ciencia + chat para ajustarlos
            </Text>
          </View>
          {plan && !mostrarForm && (
            <TouchableOpacity
              style={styles.btnEditar}
              onPress={() => setMostrarForm(true)}
            >
              <Text style={styles.textoBtnEditar}>Nuevo plan</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* FORMULARIO */}
        {mostrarForm && (
          <View style={styles.card}>
            <Text style={styles.label}>¿Qué querés armar?</Text>
            <View style={styles.filaChips}>
              {[
                { id: "ambos", label: "Ambos" },
                { id: "entrenamiento", label: "Entrenamiento" },
                { id: "nutricion", label: "Comidas" },
              ].map((op) => (
                <TouchableOpacity
                  key={op.id}
                  style={[styles.chip, tipoPlan === op.id && styles.chipActivo]}
                  onPress={() =>
                    setTipoPlan(op.id as DatosUsuarioIA["tipoPlan"])
                  }
                >
                  <Text
                    style={[
                      styles.textoChip,
                      tipoPlan === op.id && styles.textoChipActivo,
                    ]}
                  >
                    {op.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Objetivo</Text>
            <View style={styles.filaChips}>
              {OBJETIVOS.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[styles.chip, objetivo === item && styles.chipActivo]}
                  onPress={() => setObjetivo(item)}
                >
                  <Text
                    style={[
                      styles.textoChip,
                      objetivo === item && styles.textoChipActivo,
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {tipoPlan !== "nutricion" && (
              <>
                <Text style={styles.label}>Nivel</Text>
                <View style={styles.filaChips}>
                  {NIVELES.map((item) => (
                    <TouchableOpacity
                      key={item}
                      style={[styles.chip, nivel === item && styles.chipActivo]}
                      onPress={() => setNivel(item)}
                    >
                      <Text
                        style={[
                          styles.textoChip,
                          nivel === item && styles.textoChipActivo,
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.label}>Días por semana</Text>
                <View style={styles.filaChips}>
                  {DIAS.map((d) => (
                    <TouchableOpacity
                      key={d}
                      style={[
                        styles.chip,
                        diasSemana === d && styles.chipActivo,
                      ]}
                      onPress={() => setDiasSemana(d)}
                    >
                      <Text
                        style={[
                          styles.textoChip,
                          diasSemana === d && styles.textoChipActivo,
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
                        equipamiento === eq && styles.chipActivo,
                      ]}
                      onPress={() => setEquipamiento(eq)}
                    >
                      <Text
                        style={[
                          styles.textoChip,
                          equipamiento === eq && styles.textoChipActivo,
                        ]}
                      >
                        {eq}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            <Text style={styles.label}>Tus datos (edad, peso y altura)</Text>
            <View style={styles.filaInputs}>
              <TextInput
                style={styles.inputMini}
                placeholder="Edad"
                placeholderTextColor={UI.textMuted}
                keyboardType="numeric"
                value={edad}
                onChangeText={setEdad}
              />
              <TextInput
                style={styles.inputMini}
                placeholder="Peso (kg)"
                placeholderTextColor={UI.textMuted}
                keyboardType="numeric"
                value={pesoKg}
                onChangeText={setPesoKg}
              />
              <TextInput
                style={styles.inputMini}
                placeholder="Altura (cm)"
                placeholderTextColor={UI.textMuted}
                keyboardType="numeric"
                value={alturaCm}
                onChangeText={setAlturaCm}
              />
            </View>

            <Text style={styles.label}>
              ¿Tenés alguna enfermedad, alergia, intolerancia o lesión?
            </Text>
            <TextInput
              style={styles.inputArea}
              placeholder="Ej: celiaquía, intolerancia a la lactosa, diabetes, dolor de rodilla..."
              placeholderTextColor={UI.textMuted}
              multiline
              value={condicionesSalud}
              onChangeText={setCondicionesSalud}
            />

            <Text style={styles.label}>¿Qué alimentos evitás o preferís?</Text>
            <TextInput
              style={styles.inputArea}
              placeholder="Ej: no como pescado ni palta, prefiero comidas rápidas y simples..."
              placeholderTextColor={UI.textMuted}
              multiline
              value={restricciones}
              onChangeText={setRestricciones}
            />

            <TouchableOpacity
              style={styles.btnGenerar}
              onPress={pedirPlan}
              disabled={cargando}
            >
              {cargando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <MaterialCommunityIcons
                    name="auto-fix"
                    size={20}
                    color="#FFF"
                  />
                  <Text style={styles.textoBtnGenerar}>
                    Generar plan con IA
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <Text style={styles.notaOrientativa}>
              Los planes son orientativos y basados en literatura general. Ante
              cualquier enfermedad o lesión, consultá con un médico o
              nutricionista.
            </Text>
          </View>
        )}

        {/* RESULTADO DEL PLAN */}
        {plan && !mostrarForm && (
          <View style={{ gap: 16 }}>
            <View style={styles.card}>
              <Text style={styles.seccionTitulo}>Estrategia general</Text>
              <Text style={styles.textoBody}>{plan.resumen}</Text>
            </View>

            {plan.nutricion && (
              <View style={styles.card}>
                <Text style={styles.seccionTitulo}>Plan Nutricional</Text>
                <View style={styles.filaMacros}>
                  <View style={styles.macroBox}>
                    <Text
                      style={[styles.macroValor, { color: UI.accentPrimary }]}
                    >
                      {plan.nutricion.caloriasObjetivo}
                    </Text>
                    <Text style={styles.macroLabel}>KCAL</Text>
                  </View>
                  <View style={styles.macroBox}>
                    <Text style={styles.macroValor}>
                      {plan.nutricion.proteinaG}g
                    </Text>
                    <Text style={styles.macroLabel}>PROT</Text>
                  </View>
                  <View style={styles.macroBox}>
                    <Text style={styles.macroValor}>
                      {plan.nutricion.carbohidratosG}g
                    </Text>
                    <Text style={styles.macroLabel}>CARBS</Text>
                  </View>
                  <View style={styles.macroBox}>
                    <Text style={styles.macroValor}>
                      {plan.nutricion.grasasG}g
                    </Text>
                    <Text style={styles.macroLabel}>GRASAS</Text>
                  </View>
                </View>

                {plan.nutricion.porQueMacros ? (
                  <View style={styles.cajaCiencia}>
                    <Text style={styles.tituloCiencia}>
                      ¿Por qué estos macros?
                    </Text>
                    <Text style={styles.textoCiencia}>
                      {plan.nutricion.porQueMacros}
                    </Text>
                  </View>
                ) : null}

                {plan.nutricion.comidas.map((c, i) => (
                  <View key={i} style={styles.itemComida}>
                    <Text style={styles.nombreComida}>{c.nombre}</Text>
                    <Text style={styles.textoOpcionComida}>
                      <Text style={styles.badgeOpcion}>Opción 1: </Text>
                      {c.opcion1}
                    </Text>
                    <Text style={[styles.textoOpcionComida, { marginTop: 6 }]}>
                      <Text style={styles.badgeOpcion}>Opción 2: </Text>
                      {c.opcion2}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {plan.entrenamiento && (
              <View style={styles.card}>
                <View style={styles.filaHeaderPlan}>
                  <Text
                    style={[styles.seccionTitulo, { flex: 1, marginBottom: 0 }]}
                  >
                    {plan.entrenamiento.nombreCarpeta}
                  </Text>
                  <TouchableOpacity
                    style={styles.btnGuardarRutinas}
                    onPress={() => guardarEnRutinas()}
                  >
                    <MaterialCommunityIcons
                      name="folder-plus"
                      size={16}
                      color="#FFF"
                    />
                    <Text style={styles.textoGuardarRutinas}>
                      Guardar en Rutinas
                    </Text>
                  </TouchableOpacity>
                </View>

                {plan.entrenamiento.porQueRutina ? (
                  <View style={[styles.cajaCiencia, { marginTop: 12 }]}>
                    <Text style={styles.tituloCiencia}>
                      ¿Por qué esta rutina?
                    </Text>
                    <Text style={styles.textoCiencia}>
                      {plan.entrenamiento.porQueRutina}
                    </Text>
                  </View>
                ) : null}

                {plan.entrenamiento.dias.map((dia, i) => (
                  <View key={i} style={styles.bloqueDia}>
                    <Text style={styles.nombreDia}>{dia.nombreDia}</Text>
                    <Text style={styles.enfoqueDia}>{dia.enfoque}</Text>
                    {dia.ejercicios.map((ej, j) => (
                      <View key={j} style={{ marginBottom: 6 }}>
                        <Text style={styles.filaEj}>
                          • {ej.nombre} — {ej.series} × {ej.reps} (
                          {ej.descansoSeg}s)
                        </Text>
                        {ej.nota ? (
                          <Text style={styles.notaEj}>{ej.nota}</Text>
                        ) : null}
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            )}

            {/* CHAT CONVERSACIONAL PARA PREGUNTAR O AJUSTAR */}
            <View style={styles.card}>
              <Text style={styles.seccionTitulo}>
                Preguntar o ajustar con la IA
              </Text>
              <Text style={[styles.textoBody, { marginBottom: 12 }]}>
                Pedile cambios de comidas, reemplazos de ejercicios o preguntale
                el porqué de cualquier punto.
              </Text>

              {mensajesChat.map((m, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.burbujaChat,
                    m.role === "user" ? styles.burbujaUser : styles.burbujaIA,
                  ]}
                >
                  <Text
                    style={[
                      styles.textoBurbuja,
                      m.role !== "user" && styles.textoBurbujaIA,
                    ]}
                  >
                    {m.text}
                  </Text>
                </View>
              ))}

              {enviandoChat && (
                <View style={[styles.burbujaChat, styles.burbujaIA]}>
                  <ActivityIndicator size="small" color={UI.accentPrimary} />
                </View>
              )}

              <View style={styles.filaInputChat}>
                <TextInput
                  style={styles.inputChat}
                  placeholder="Ej: Cambiame la merienda o explicame el volumen..."
                  placeholderTextColor={UI.textMuted}
                  value={inputChat}
                  onChangeText={setInputChat}
                  multiline
                />
                <TouchableOpacity
                  style={styles.btnEnviarChat}
                  onPress={enviarMensajeChat}
                  disabled={enviandoChat}
                >
                  <MaterialCommunityIcons name="send" size={18} color="#FFF" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (UI: UIPalette) =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.bgApp, paddingHorizontal: 16 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
    gap: 10,
  },
  titulo: {
    color: UI.textPrimary,
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subtitulo: { color: UI.textSecondary, fontSize: 13, marginTop: 2 },
  btnEditar: {
    backgroundColor: UI.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: UI.accentPrimary,
  },
  textoBtnEditar: { color: UI.accentPrimary, fontSize: 12, fontWeight: "700" },
  card: {
    backgroundColor: UI.bgCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  label: {
    color: UI.textSecondary,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
    marginTop: 12,
  },
  filaChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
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
  textoChip: { color: UI.textSecondary, fontSize: 12, fontWeight: "600" },
  textoChipActivo: { color: UI.accentPrimary, fontWeight: "700" },
  filaInputs: { flexDirection: "row", gap: 8 },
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
    textAlign: "center",
  },
  inputArea: {
    backgroundColor: UI.bgInput,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    color: UI.textPrimary,
    padding: 12,
    minHeight: 68,
    textAlignVertical: "top",
    fontSize: 13,
  },
  btnGenerar: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    backgroundColor: UI.accentPrimary,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 18,
  },
  textoBtnGenerar: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  notaOrientativa: {
    color: UI.textMuted,
    fontSize: 11,
    textAlign: "center",
    marginTop: 12,
    lineHeight: 16,
  },
  seccionTitulo: {
    color: UI.textPrimary,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 8,
  },
  textoBody: { color: UI.textSecondary, fontSize: 13, lineHeight: 20 },
  filaMacros: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: UI.bgInput,
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 12,
  },
  macroBox: { flex: 1, alignItems: "center" },
  macroValor: { color: UI.textPrimary, fontSize: 16, fontWeight: "800" },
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
    marginBottom: 14,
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
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: UI.borderSubtle,
  },
  nombreComida: {
    color: UI.accentPrimary,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 6,
  },
  textoOpcionComida: { color: UI.textSecondary, fontSize: 13, lineHeight: 19 },
  badgeOpcion: { color: UI.textPrimary, fontWeight: "700" },
  filaHeaderPlan: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  btnGuardarRutinas: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: UI.accentPrimary,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
  },
  textoGuardarRutinas: { color: "#FFF", fontSize: 12, fontWeight: "700" },
  bloqueDia: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: UI.borderSubtle,
  },
  nombreDia: { color: UI.accentPrimary, fontSize: 14, fontWeight: "700" },
  enfoqueDia: { color: UI.textMuted, fontSize: 12, marginBottom: 8 },
  filaEj: {
    color: UI.textPrimary,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 20,
  },
  notaEj: {
    color: UI.textSecondary,
    fontSize: 12,
    paddingLeft: 10,
    lineHeight: 17,
  },
  burbujaChat: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    maxWidth: "90%",
  },
  burbujaUser: {
    alignSelf: "flex-end",
    backgroundColor: UI.accentPrimary,
  },
  burbujaIA: {
    alignSelf: "flex-start",
    backgroundColor: UI.bgInput,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  textoBurbuja: { color: "#FFFFFF", fontSize: 13, lineHeight: 19 },
  textoBurbujaIA: { color: UI.textPrimary },
  filaInputChat: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginTop: 8,
  },
  inputChat: {
    flex: 1,
    backgroundColor: UI.bgInput,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    color: UI.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    maxHeight: 100,
    fontSize: 13,
  },
  btnEnviarChat: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: UI.accentPrimary,
    justifyContent: "center",
    alignItems: "center",
  },
});
