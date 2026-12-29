import {
  cancelarNotificacionDescanso,
  iniciarNotificacionDescanso,
  KEY_ESTADO_DESCANSO,
  manejarAccionNotificacion,
  pausarNotificacionDescanso,
  pedirPermisoNotificaciones,
} from "../utils/notificacionDescanso";

import ModalCompartirEntreno from "../components/ModalCompartirEntreno";

import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import DraggableFlatList, {
  ScaleDecorator,
} from "react-native-draggable-flatlist";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  Alert,
  Animated,
  AppState,
  Dimensions,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from "react-native";
import {
  GestureHandlerRootView,
  Swipeable,
} from "react-native-gesture-handler";
import { EJERCICIOS_DB, EQUIPAMIENTO, GRUPOS_MUSCULARES } from "../ejercicios";

// ==========================================
// PALETA DE DISEÑO PROFESIONAL (OBSIDIAN THEME)
// ==========================================
import { UIPalette } from "../constants/ui";
import { useTheme } from "../context/ThemeContext";

export default function PantallaRutina() {
  const { ui: UI } = useTheme();
  const styles = useMemo(() => createStyles(UI), [UI]);
  const viewShotRef = useRef<any>(null);
  const insets = useSafeAreaInsets();
  const { rutina } = useLocalSearchParams();
  const router = useRouter();

  // Escuchador de teclado para ocultar elementos flotantes y ajustar el scroll
  const [tecladoVisible, setTecladoVisible] = useState(false);

  useEffect(() => {
    const showSubscription = Keyboard.addListener("keyboardDidShow", () =>
      setTecladoVisible(true),
    );
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () =>
      setTecladoVisible(false),
    );
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  // Estados modales
  const [modalVisible, setModalVisible] = useState(false);
  const [modalCrearEjercicioVisible, setModalCrearEjercicioVisible] =
    useState(false);
  const [ejercicioDetalle, setEjercicioDetalle] = useState<any | null>(null);
  const [opcionesEjercicioId, setOpcionesEjercicioId] = useState<string | null>(
    null,
  );
  const [ejercicioAReemplazar, setEjercicioAReemplazar] = useState<
    string | null
  >(null);
  const [ejercicioEditandoId, setEjercicioEditandoId] = useState<string | null>(
    null,
  );
  const [modalReordenarVisible, setModalReordenarVisible] = useState(false);
  const [modalTerminarVisible, setModalTerminarVisible] = useState(false);
  const [modalCompartirVisible, setModalCompartirVisible] = useState(false);

  // Estados de métricas y entrenamiento
  const [recordsLogrados, setRecordsLogrados] = useState(0);
  const [notasEntreno, setNotasEntreno] = useState("");
  const [fondoFacha, setFondoFacha] = useState<string | null>(null);
  const [rutinaActiva, setRutinaActiva] = useState(false);
  const [tiempoGlobal, setTiempoGlobal] = useState(0);

  const [inputEnfocado, setInputEnfocado] = useState<string | null>(null);
  const [serieConAlerta, setSerieConAlerta] = useState<string | null>(null);

  // Dimensiones para compartir póster
  const anchoPantalla = Dimensions.get("window").width;
  const altoHistoria = anchoPantalla * (16 / 9);
  const escalaVisual = 0.85;
  const compensacionMargen = -(altoHistoria * ((1 - escalaVisual) / 2));
  const [escalaStats, setEscalaStats] = useState(1);
  const [scrollHabilitado, setScrollEnabled] = useState(true);
  const pan = useRef(new Animated.ValueXY()).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        setScrollEnabled(false);
        pan.setOffset({ x: (pan.x as any)._value, y: (pan.y as any)._value });
        pan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: () => {
        setScrollEnabled(true);
        pan.flattenOffset();
      },
      onPanResponderTerminate: () => {
        setScrollEnabled(true);
        pan.flattenOffset();
      },
    }),
  ).current;

  // Catálogo y filtros
  const [busquedaCatalog, setBusquedaCatalog] = useState("");
  const [filtroEquipamientoCat, setFiltroEquipamientoCat] =
    useState("Todo Equipamiento");
  const [filtroMusculoCat, setFiltroMusculoCat] = useState("Todos Músculos");
  const [busquedaSubModal, setBusquedaSubModal] = useState("");
  const [verMisEjercicios, setVerMisEjercicios] = useState(false);

  const [ejerciciosSeleccionados, setEjerciciosSeleccionados] = useState<any[]>(
    [],
  );
  const [ejerciciosPersonalizados, setEjerciciosPersonalizados] = useState<
    any[]
  >([]);
  const [historial, setHistorial] = useState<any[]>([]);

  // Formulario creación
  const [nuevoNombreEjercicio, setNuevoNombreEjercicio] = useState("");
  const [nuevoEquipamiento, setNuevoEquipamiento] = useState("Ninguno");
  const [nuevoMusculoEjercicio, setNuevoMusculoEjercicio] = useState("Pecho");
  const [nuevoMediaUrl, setNuevoMediaUrl] = useState("");
  const [nuevaDescripcion, setNuevaDescripcion] = useState("");
  const [nuevosMusculosSecundarios, setNuevosMusculosSecundarios] = useState<
    string[]
  >([]);
  const [tipoSelectorAbierto, setTipoSelectorAbierto] = useState<
    | "equipamiento"
    | "primario"
    | "secundario"
    | "filtroEquipoCat"
    | "filtroMusculoCat"
    | null
  >(null);

  // Temporizador de descanso (Por serie)
  const [ejercicioEditandoDescanso, setEjercicioEditandoDescanso] = useState<
    string | null
  >(null);
  const [tempMinutos, setTempMinutos] = useState(2);
  const [tempSegundos, setTempSegundos] = useState(0);
  const [segundos, setSegundos] = useState(0);
  const [activo, setActivo] = useState(false);

  // Temporizador global paralelo (Header)
  const [modalTimerGlobalVisible, setModalTimerGlobalVisible] = useState(false);
  const [tempGlobalMinutos, setTempGlobalMinutos] = useState(1);
  const [tempGlobalSegundos, setTempGlobalSegundos] = useState(0);
  const [segundosGlobales, setSegundosGlobales] = useState(0);
  const [timerGlobalActivo, setTimerGlobalActivo] = useState(false);

  const [nombreUsuario, setNombreUsuario] = useState("Atleta");
  const appState = useRef(AppState.currentState);
  const inicioRutinaRef = useRef<number | null>(null);
  const finDescansoRef = useRef<number | null>(null);
  const finTimerGlobalRef = useRef<number | null>(null);

  useEffect(() => {
    const cargarNombre = async () => {
      const nombreGuardado = await AsyncStorage.getItem("@nombre_usuario");
      if (nombreGuardado) setNombreUsuario(nombreGuardado);
    };

    cargarRutina();
    cargarEjerciciosPersonalizados();
    cargarHistorial();
    cargarEstadoGlobal();
    cargarNombre();
    pedirPermisoNotificaciones();
  }, []);

  const cargarEstadoGlobal = async () => {
    const act = await AsyncStorage.getItem("@rutina_activa");
    if (act) {
      const pAct = JSON.parse(act);
      if (pAct.nombre === rutina) {
        inicioRutinaRef.current = pAct.timestamp; // <-- NUEVO
        setRutinaActiva(true);
        setTiempoGlobal(
          Math.max(0, Math.floor((Date.now() - pAct.timestamp) / 1000)),
        );

        const desc = await AsyncStorage.getItem("@descanso_activo");
        if (desc) {
          const pDesc = JSON.parse(desc);
          const rem = Math.ceil((pDesc.endTime - Date.now()) / 1000);
          if (rem > 0) {
            finDescansoRef.current = pDesc.endTime; // <-- NUEVO
            setActivo(true);
            setSegundos(rem);
          } else {
            AsyncStorage.removeItem("@descanso_activo");
          }
        }
      }
    }
  };

  // Calcula todos los tiempos comparando contra el reloj real del celular
  const sincronizarTiempos = () => {
    const ahora = Date.now();

    // 1. Duración total del entrenamiento
    if (inicioRutinaRef.current) {
      setTiempoGlobal(
        Math.max(0, Math.floor((ahora - inicioRutinaRef.current) / 1000)),
      );
    }

    // 2. Descanso entre series
    if (finDescansoRef.current) {
      const restantes = Math.ceil((finDescansoRef.current - ahora) / 1000);
      if (restantes <= 0) {
        cancelarNotificacionDescanso();
        finDescansoRef.current = null;
        setActivo(false);
        setSegundos(0);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        AsyncStorage.removeItem("@descanso_activo");
      } else {
        setSegundos(restantes);
      }
    }

    // 3. Temporizador global (reloj del header)
    if (finTimerGlobalRef.current) {
      const restantesG = Math.ceil((finTimerGlobalRef.current - ahora) / 1000);
      if (restantesG <= 0) {
        finTimerGlobalRef.current = null;
        setTimerGlobalActivo(false);
        setSegundosGlobales(0);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert(
          "⏱️ Tiempo cumplido",
          "El temporizador adicional ha finalizado.",
        );
        AsyncStorage.removeItem("@timer_global_activo");
      } else {
        setSegundosGlobales(restantesG);
      }
    }
  };

  // Un solo intervalo liviano que refresca la pantalla cada 500ms
  useEffect(() => {
    if (!rutinaActiva && !activo && !timerGlobalActivo) return;

    sincronizarTiempos();
    const interval = setInterval(sincronizarTiempos, 500);
    return () => clearInterval(interval);
  }, [rutinaActiva, activo, timerGlobalActivo]);

  // Sincroniza los botones de la notificación (-15s, Pausar/Reanudar, +15s) y la vuelta del segundo plano
  useEffect(() => {
    const aplicarEstadoNotif = (estado: any) => {
      if (!estado || !estado.activo) {
        finDescansoRef.current = null;
        setActivo(false);
        setSegundos(0);
        AsyncStorage.removeItem("@descanso_activo");
        return;
      }

      if (estado.pausado) {
        finDescansoRef.current = null;
        setActivo(false);
        setSegundos(estado.segundosRestantes);
        AsyncStorage.removeItem("@descanso_activo");
      } else {
        const restantes = Math.max(
          0,
          Math.ceil((estado.finTimestamp - Date.now()) / 1000),
        );
        if (restantes <= 0) {
          finDescansoRef.current = null;
          setActivo(false);
          setSegundos(0);
          AsyncStorage.removeItem("@descanso_activo");
        } else {
          finDescansoRef.current = estado.finTimestamp;
          setActivo(true);
          setSegundos(restantes);
          AsyncStorage.setItem(
            "@descanso_activo",
            JSON.stringify({ endTime: estado.finTimestamp }),
          );
        }
      }
    };

    // 1. Si tocás los botones de la notificación con la app abierta
    let unsubNotifee: (() => void) | undefined;
    if (Constants.appOwnership !== "expo") {
      try {
        const notifee = require("@notifee/react-native").default;
        const { EventType } = require("@notifee/react-native");
        unsubNotifee = notifee.onForegroundEvent(
          async ({ type, detail }: any) => {
            if (type === EventType.ACTION_PRESS) {
              const nuevoEstado = await manejarAccionNotificacion(
                detail.pressAction?.id,
              );
              if (nuevoEstado) aplicarEstadoNotif(nuevoEstado);
            }
          },
        );
      } catch {}
    }

    // 2. Al volver del segundo plano, sincroniza el tiempo y posibles toques en la notificación
    const subscription = AppState.addEventListener(
      "change",
      async (nextAppState) => {
        if (
          appState.current.match(/inactive|background/) &&
          nextAppState === "active"
        ) {
          const raw = await AsyncStorage.getItem(KEY_ESTADO_DESCANSO);
          if (raw) {
            aplicarEstadoNotif(JSON.parse(raw));
          }
          sincronizarTiempos();
        }
        appState.current = nextAppState;
      },
    );

    return () => {
      if (unsubNotifee) unsubNotifee();
      subscription.remove();
    };
  }, []);

  const iniciarDescanso = (tiempoEnSegundos: number, nombreEj: string = "") => {
    const endTime = Date.now() + tiempoEnSegundos * 1000;
    finDescansoRef.current = endTime;
    setSegundos(tiempoEnSegundos);
    setActivo(true);
    iniciarNotificacionDescanso(tiempoEnSegundos);
    AsyncStorage.setItem(
      "@descanso_activo",
      JSON.stringify({ endTime, ejercicio: nombreEj }),
    );
  };

  const togglePausaDescanso = () => {
    if (activo) {
      finDescansoRef.current = null;
      setActivo(false);
      AsyncStorage.removeItem("@descanso_activo");
      pausarNotificacionDescanso(segundos);
    } else if (segundos > 0) {
      const endTime = Date.now() + segundos * 1000;
      finDescansoRef.current = endTime;
      setActivo(true);
      AsyncStorage.setItem("@descanso_activo", JSON.stringify({ endTime }));
      iniciarNotificacionDescanso(segundos);
    }
  };

  const ajustarDescanso = (delta: number) => {
    const n = Math.max(0, segundos + delta);
    setSegundos(n);

    if (n <= 0) {
      finDescansoRef.current = null;
      setActivo(false);
      AsyncStorage.removeItem("@descanso_activo");
      cancelarNotificacionDescanso();
      return;
    }

    if (activo) {
      const nuevoFin = Date.now() + n * 1000;
      finDescansoRef.current = nuevoFin;
      AsyncStorage.setItem(
        "@descanso_activo",
        JSON.stringify({ endTime: nuevoFin }),
      );
      iniciarNotificacionDescanso(n);
    } else {
      pausarNotificacionDescanso(n);
    }
  };

  const iniciarTimerGlobal = () => {
    const total = tempGlobalMinutos * 60 + tempGlobalSegundos;
    if (total > 0) {
      const endTime = Date.now() + total * 1000;
      finTimerGlobalRef.current = endTime;
      setSegundosGlobales(total);
      setTimerGlobalActivo(true);
      AsyncStorage.setItem("@timer_global_activo", JSON.stringify({ endTime }));
      setModalTimerGlobalVisible(false);
    }
  };

  const cargarRutina = async () => {
    try {
      const datos = await AsyncStorage.getItem(`@rutina_${rutina}`);
      if (datos !== null) setEjerciciosSeleccionados(JSON.parse(datos));
    } catch (e) {
      console.error(e);
    }
  };

  const cargarEjerciciosPersonalizados = async () => {
    try {
      const datos = await AsyncStorage.getItem("@ejercicios_custom");
      if (datos !== null) setEjerciciosPersonalizados(JSON.parse(datos));
    } catch (e) {
      console.error(e);
    }
  };

  const cargarHistorial = async () => {
    try {
      const datos = await AsyncStorage.getItem("@historial_entrenamientos");
      if (datos !== null) setHistorial(JSON.parse(datos));
    } catch (e) {
      console.error(e);
    }
  };

  const guardarRutina = async (nuevosDatos: any[]) => {
    try {
      await AsyncStorage.setItem(
        `@rutina_${rutina}`,
        JSON.stringify(nuevosDatos),
      );
    } catch (e) {
      console.error(e);
    }
  };

  const seleccionarMedia = async () => {
    Alert.alert("Aviso", "Función de galería deshabilitada temporalmente.");
  };

  const elegirFondoFacha = async () => {
    Alert.alert(
      "Aviso",
      "Fondos personalizados deshabilitados por actualización.",
    );
  };

  const guardarEnGaleria = async () => {
    Alert.alert("Aviso", "Función de galería deshabilitada temporalmente.");
  };

  const toggleMusculoSecundario = (musculo: string) => {
    if (nuevosMusculosSecundarios.includes(musculo)) {
      setNuevosMusculosSecundarios(
        nuevosMusculosSecundarios.filter((m) => m !== musculo),
      );
    } else {
      setNuevosMusculosSecundarios([...nuevosMusculosSecundarios, musculo]);
    }
  };

  const crearEjercicioPersonalizado = async () => {
    if (nuevoNombreEjercicio.trim() === "") {
      Alert.alert(
        "Nombre requerido",
        "Ingresá un nombre para registrar el ejercicio.",
      );
      return;
    }
    const todosLosMusculos = [
      nuevoMusculoEjercicio,
      ...nuevosMusculosSecundarios,
    ];
    const nuevoEj = {
      id: ejercicioEditandoId ? ejercicioEditandoId : `custom_${Date.now()}`,
      nombre: nuevoNombreEjercicio.trim(),
      equipamiento: nuevoEquipamiento,
      musculo: nuevoMusculoEjercicio,
      imagenUrl: nuevoMediaUrl,
      gifUrl: "",
      descripcion: nuevaDescripcion.trim(),
      musculosTrabajados: todosLosMusculos,
    };

    let nuevaLista = ejercicioEditandoId
      ? ejerciciosPersonalizados.map((e) =>
          e.id === ejercicioEditandoId ? nuevoEj : e,
        )
      : [...ejerciciosPersonalizados, nuevoEj];

    setEjerciciosPersonalizados(nuevaLista);
    try {
      await AsyncStorage.setItem(
        "@ejercicios_custom",
        JSON.stringify(nuevaLista),
      );
    } catch (e) {
      console.error(e);
    }

    setModalCrearEjercicioVisible(false);
    setEjercicioEditandoId(null);
    setNuevosMusculosSecundarios([]);
  };

  const eliminarEjercicioDeDB = (idCustom: string) => {
    Alert.alert(
      "Borrar ejercicio",
      "¿Querés eliminar permanentemente este ejercicio?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            const nuevaLista = ejerciciosPersonalizados.filter(
              (e) => e.id !== idCustom,
            );
            setEjerciciosPersonalizados(nuevaLista);
            await AsyncStorage.setItem(
              "@ejercicios_custom",
              JSON.stringify(nuevaLista),
            );
          },
        },
      ],
    );
  };

  const TODOS_LOS_EJERCICIOS = [...EJERCICIOS_DB, ...ejerciciosPersonalizados];

  const ejerciciosFiltrados = TODOS_LOS_EJERCICIOS.filter((e) => {
    const coincideBusqueda = e.nombre
      .toLowerCase()
      .includes(busquedaCatalog.toLowerCase());
    const coincideMusculo =
      filtroMusculoCat === "Todos Músculos" ||
      e.musculo === filtroMusculoCat ||
      (e.musculosTrabajados && e.musculosTrabajados.includes(filtroMusculoCat));
    const coincideEquipo =
      filtroEquipamientoCat === "Todo Equipamiento" ||
      e.equipamiento === filtroEquipamientoCat;
    const coincideCustom = verMisEjercicios ? e.id.includes("custom") : true;
    return (
      coincideBusqueda && coincideMusculo && coincideEquipo && coincideCustom
    );
  });

  const agregarEjercicio = (ejData: any) => {
    const nuevo = {
      id: Date.now().toString(),
      nombre: ejData.nombre,
      descanso: 180,
      originalId: ejData.id,
      series: [
        {
          id: Date.now().toString() + "s",
          kg: "",
          reps: "",
          completada: false,
        },
      ],
    };

    if (ejercicioAReemplazar) {
      const index = ejerciciosSeleccionados.findIndex(
        (e) => e.id === ejercicioAReemplazar,
      );
      if (index !== -1) {
        const nuevos = [...ejerciciosSeleccionados];
        nuevos[index] = nuevo;
        setEjerciciosSeleccionados(nuevos);
        guardarRutina(nuevos);
      }
      setEjercicioAReemplazar(null);
    } else {
      const datos = [...ejerciciosSeleccionados, nuevo];
      setEjerciciosSeleccionados(datos);
      guardarRutina(datos);
    }
    setModalVisible(false);
  };

  const prepararReemplazo = (id: string) => {
    setEjercicioAReemplazar(id);
    setOpcionesEjercicioId(null);
    setModalVisible(true);
  };

  const eliminarEjercicio = (id: string) => {
    const datos = ejerciciosSeleccionados.filter((e) => e.id !== id);
    setEjerciciosSeleccionados(datos);
    guardarRutina(datos);
    setOpcionesEjercicioId(null);
  };

  const toggleSerie = (idEjercicio: string, idSerie: string) => {
    let descansoParaActivar = 0;
    let nombreEj = "";
    let faltoDato = false;

    const datos = ejerciciosSeleccionados.map((ej) => {
      if (ej.id === idEjercicio) {
        nombreEj = ej.nombre;
        return {
          ...ej,
          series: ej.series.map((serie: any) => {
            if (serie.id === idSerie) {
              const nuevoEstado = !serie.completada;

              // Si intenta marcar como completada sin reps cargadas, avisa en amarillo
              if (nuevoEstado && (!serie.reps || parseInt(serie.reps) <= 0)) {
                faltoDato = true;
                Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Warning,
                );
                return serie;
              }

              if (nuevoEstado) descansoParaActivar = ej.descanso ?? 120;
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              return { ...serie, completada: nuevoEstado };
            }
            return serie;
          }),
        };
      }
      return ej;
    });

    if (faltoDato) {
      setSerieConAlerta(idSerie);
      return;
    }

    setSerieConAlerta(null);
    setEjerciciosSeleccionados(datos);
    guardarRutina(datos);
    if (descansoParaActivar > 0) iniciarDescanso(descansoParaActivar, nombreEj);
  };

  const eliminarSerie = (idEj: string, idS: string) => {
    const datos = ejerciciosSeleccionados.map((e) =>
      e.id === idEj
        ? { ...e, series: e.series.filter((s: any) => s.id !== idS) }
        : e,
    );
    setEjerciciosSeleccionados(datos);
    guardarRutina(datos);
  };

  const actualizarSerie = (
    idEj: string,
    idS: string,
    campo: string,
    valor: string,
  ) => {
    const datos = ejerciciosSeleccionados.map((e) =>
      e.id === idEj
        ? {
            ...e,
            series: e.series.map((s: any) =>
              s.id === idS ? { ...s, [campo]: valor } : s,
            ),
          }
        : e,
    );
    setEjerciciosSeleccionados(datos);
    guardarRutina(datos);
  };

  const actualizarNotaEjercicio = (idEj: string, nota: string) => {
    const datos = ejerciciosSeleccionados.map((e) =>
      e.id === idEj ? { ...e, notas: nota } : e,
    );
    setEjerciciosSeleccionados(datos);
    guardarRutina(datos);
  };

  const guardarDescansoPersonalizado = () => {
    const totalSegundos = tempMinutos * 60 + tempSegundos;
    const datos = ejerciciosSeleccionados.map((e) =>
      e.id === ejercicioEditandoDescanso
        ? { ...e, descanso: totalSegundos }
        : e,
    );
    setEjerciciosSeleccionados(datos);
    guardarRutina(datos);
    setEjercicioEditandoDescanso(null);
  };

  const obtenerSerieAnterior = (
    nombreEjercicio: string,
    indiceSerie: number,
  ) => {
    for (let i = historial.length - 1; i >= 0; i--) {
      const sesion = historial[i];
      const ej = sesion.ejercicios.find(
        (e: any) => e.nombre === nombreEjercicio,
      );
      if (ej && ej.series[indiceSerie]?.completada)
        return ej.series[indiceSerie];
    }
    return null;
  };

  const esRecord = (kgActual: string, repsActual: string, anterior: any) => {
    if (!anterior) return false;
    const kg = parseFloat(kgActual) || 0;
    const reps = parseInt(repsActual) || 0;
    const kgAnt = parseFloat(anterior.kg) || 0;
    const repsAnt = parseInt(anterior.reps) || 0;
    if (kg > kgAnt) return true;
    if (kg === kgAnt && reps > repsAnt) return true;
    return false;
  };

  const calcularVolumen = () => {
    let vol = 0;
    ejerciciosSeleccionados.forEach((ej) => {
      ej.series.forEach((s: any) => {
        if (s.completada)
          vol += (parseFloat(s.kg) || 0) * (parseInt(s.reps) || 0);
      });
    });
    return vol;
  };

  const calcularSeries = () => {
    let count = 0;
    ejerciciosSeleccionados.forEach((ej) => {
      ej.series.forEach((s: any) => {
        if (s.completada) count++;
      });
    });
    return count;
  };

  const calcularProgreso = () => {
    let total = 0;
    let completadas = 0;
    ejerciciosSeleccionados.forEach((ej) => {
      ej.series.forEach((s: any) => {
        total++;
        if (s.completada) completadas++;
      });
    });
    return total === 0 ? 0 : (completadas / total) * 100;
  };

  const terminarEntrenamiento = () => {
    let records = 0;
    ejerciciosSeleccionados.forEach((ej) => {
      ej.series.forEach((s: any, idx: number) => {
        if (
          s.completada &&
          esRecord(s.kg, s.reps, obtenerSerieAnterior(ej.nombre, idx))
        ) {
          records++;
        }
      });
    });
    setRecordsLogrados(records);
    setRutinaActiva(false);
    setModalTerminarVisible(true);
  };

  const descartarEntrenamiento = () => {
    Alert.alert(
      "Descartar entreno",
      "¿Seguro que querés cancelar la sesión? Se perderá el progreso de hoy.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Descartar",
          style: "destructive",
          onPress: async () => {
            await AsyncStorage.removeItem("@rutina_activa");
            await AsyncStorage.removeItem("@descanso_activo");
            const reset = ejerciciosSeleccionados.map((ej) => ({
              ...ej,
              series: ej.series.map((s: any) => ({ ...s, completada: false })),
            }));
            guardarRutina(reset);
            inicioRutinaRef.current = null;
            finDescansoRef.current = null;
            finTimerGlobalRef.current = null;
            cancelarNotificacionDescanso();
            setRutinaActiva(false);
            setTiempoGlobal(0);
            setActivo(false);
            setSegundos(0);
            setModalCompartirVisible(false);
            setModalTerminarVisible(false);
            router.back();
          },
        },
      ],
    );
  };

  const ejecutarFinalizacion = async () => {
    try {
      const nuevaSesion = {
        id: Date.now().toString(),
        fecha: new Date().toISOString(),
        rutinaNombre: rutina,
        volumen: calcularVolumen(),
        ejercicios: ejerciciosSeleccionados,
        tiempo: tiempoGlobal,
        notas: notasEntreno,
      };

      const nuevoHistorial = [...historial, nuevaSesion];
      setHistorial(nuevoHistorial);

      await AsyncStorage.setItem(
        "@historial_entrenamientos",
        JSON.stringify(nuevoHistorial),
      );
      await AsyncStorage.removeItem("@rutina_activa");
      await AsyncStorage.removeItem("@descanso_activo");

      const reset = ejerciciosSeleccionados.map((ej) => ({
        ...ej,
        series: ej.series.map((s: any) => ({ ...s, completada: false })),
      }));
      guardarRutina(reset);

      inicioRutinaRef.current = null;
      finDescansoRef.current = null;
      finTimerGlobalRef.current = null;
      cancelarNotificacionDescanso();
      setRutinaActiva(false);
      setTiempoGlobal(0);
      setActivo(false);
      setSegundos(0);
      setNotasEntreno("");
      setFondoFacha(null);
      setEscalaStats(1);
      pan.setValue({ x: 0, y: 0 });
      setModalCompartirVisible(false);
      setModalTerminarVisible(false);
      router.back();
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "No se pudo guardar la rutina en tu historial.");
    }
  };

  const renderBotonEliminarOculto = (idEjercicio: string, idSerie: string) => (
    <TouchableOpacity
      style={styles.botonEliminarSwipe}
      onPress={() => eliminarSerie(idEjercicio, idSerie)}
    >
      <MaterialCommunityIcons name="trash-can-outline" size={20} color="#FFF" />
    </TouchableOpacity>
  );

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: UI.bgApp }}>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <View
          style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}
        >
          {/* HEADER PRINCIPAL */}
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

            <View style={styles.contenedorTituloHeader}>
              <Text style={styles.tituloPrincipal} numberOfLines={1}>
                {rutinaActiva ? "Entrenamiento" : String(rutina)}
              </Text>
              {rutinaActiva && (
                <View style={styles.badgeEnVivo}>
                  <View style={styles.puntoPulsante} />
                  <Text style={styles.textoEnVivo}>EN VIVO</Text>
                </View>
              )}
            </View>

            {rutinaActiva ? (
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
              >
                {/* BOTÓN TEMPORIZADOR PARALELO */}
                <TouchableOpacity
                  style={[
                    styles.btnTimerHeaderPill,
                    timerGlobalActivo && styles.btnTimerHeaderPillActivo,
                  ]}
                  onPress={() => {
                    if (timerGlobalActivo) {
                      finTimerGlobalRef.current = null; // <-- NUEVO
                      setTimerGlobalActivo(false);
                      setSegundosGlobales(0);
                      AsyncStorage.removeItem("@timer_global_activo");
                    } else {
                      setModalTimerGlobalVisible(true);
                    }
                  }}
                >
                  <MaterialCommunityIcons
                    name={timerGlobalActivo ? "timer" : "timer-outline"}
                    size={16}
                    color={
                      timerGlobalActivo ? UI.accentPrimary : UI.textSecondary
                    }
                  />
                  {timerGlobalActivo && (
                    <Text style={styles.textoTimerHeader}>
                      {formatearDescanso(segundosGlobales)}
                    </Text>
                  )}
                </TouchableOpacity>

                {/* BOTÓN TERMINAR */}
                <TouchableOpacity
                  style={styles.btnTerminarHeader}
                  onPress={terminarEntrenamiento}
                >
                  <Text style={styles.textoTerminarHeader}>Terminar</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ width: 44 }} />
            )}
          </View>

          {rutinaActiva && (
            <View
              style={{
                height: 2.5,
                backgroundColor: UI.borderSubtle,
                width: "100%",
              }}
            >
              <View
                style={{
                  height: "100%",
                  width: `${calcularProgreso()}%`,
                  backgroundColor: UI.accentPrimary,
                }}
              />
            </View>
          )}

          {/* PANEL DE MÉTRICAS HUD */}
          {rutinaActiva && (
            <View style={styles.metricasHud}>
              <View style={styles.columnaMetrica}>
                <Text style={styles.labelMetrica}>DURACIÓN</Text>
                <Text
                  style={[styles.valorMetrica, { color: UI.accentPrimary }]}
                >
                  {formatearTiempoGlobal(tiempoGlobal)}
                </Text>
              </View>
              <View style={styles.separadorMetrica} />
              <View style={styles.columnaMetrica}>
                <Text style={styles.labelMetrica}>VOLUMEN</Text>
                <Text style={styles.valorMetrica}>{calcularVolumen()} kg</Text>
              </View>
              <View style={styles.separadorMetrica} />
              <View style={styles.columnaMetrica}>
                <Text style={styles.labelMetrica}>SERIES</Text>
                <Text style={styles.valorMetrica}>{calcularSeries()}</Text>
              </View>
            </View>
          )}

          {/* BOTÓN INICIAR SESIÓN (CUANDO NO ESTÁ ACTIVA) */}
          {!rutinaActiva && (
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.btnIniciarGrande}
              onPress={() => {
                const ahora = Date.now();
                inicioRutinaRef.current = ahora;
                setRutinaActiva(true);
                setTiempoGlobal(0);
                AsyncStorage.setItem(
                  "@rutina_activa",
                  JSON.stringify({ nombre: rutina, timestamp: ahora }),
                );
              }}
            >
              <MaterialCommunityIcons
                name="play-circle"
                size={22}
                color="#FFF"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.textoBtnIniciar}>Iniciar entrenamiento</Text>
            </TouchableOpacity>
          )}

          {/* LISTA DE EJERCICIOS (Se ajusta al teclado dinámicamente) */}
          <FlatList
            data={ejerciciosSeleccionados}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            automaticallyAdjustKeyboardInsets={true}
            contentContainerStyle={{
              paddingTop: 10,
              // Le damos un respiro enorme extra cuando el teclado está abierto
              paddingBottom:
                (tecladoVisible ? 280 : 160) + Math.max(insets.bottom, 16),
            }}
            ListFooterComponent={
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.btnAgregarEjercicioDashed}
                onPress={() => setModalVisible(true)}
              >
                <MaterialCommunityIcons
                  name="plus"
                  size={20}
                  color={UI.accentPrimary}
                />
                <Text style={styles.textoBtnAgregarEjercicio}>
                  Añadir ejercicio
                </Text>
              </TouchableOpacity>
            }
            renderItem={({ item }) => {
              const descansoActual = item.descanso ?? 120;
              const datosCompletos = TODOS_LOS_EJERCICIOS.find(
                (dbEj) => dbEj.nombre === item.nombre,
              );
              const urlMiniatura =
                datosCompletos?.imagenUrl || datosCompletos?.gifUrl;

              return (
                <View style={styles.tarjetaEjercicio}>
                  {/* CABECERA DE LA TARJETA */}
                  <View style={styles.cabeceraTarjeta}>
                    <TouchableOpacity
                      style={styles.identificadorEjercicio}
                      onPress={() => setEjercicioDetalle(datosCompletos)}
                      activeOpacity={0.7}
                    >
                      {urlMiniatura ? (
                        <Image
                          source={{ uri: urlMiniatura }}
                          style={styles.avatarMiniatura}
                        />
                      ) : (
                        <View style={styles.avatarMiniaturaPlaceholder}>
                          <MaterialCommunityIcons
                            name="dumbbell"
                            size={18}
                            color={UI.textSecondary}
                          />
                        </View>
                      )}

                      <View style={{ flex: 1 }}>
                        <Text
                          style={styles.nombreEjercicioTitulo}
                          numberOfLines={1}
                        >
                          {item.nombre}
                        </Text>
                        <TextInput
                          style={styles.inputNotasModerno}
                          placeholder="Notas de técnica o sensaciones..."
                          placeholderTextColor={UI.textMuted}
                          value={item.notas || ""}
                          onChangeText={(texto) =>
                            actualizarNotaEjercicio(item.id, texto)
                          }
                          multiline={false}
                        />
                      </View>
                    </TouchableOpacity>

                    <View style={styles.accionesCabeceraEjercicio}>
                      <TouchableOpacity
                        style={styles.pillDescanso}
                        onPress={() => {
                          setTempMinutos(Math.floor(descansoActual / 60));
                          setTempSegundos(descansoActual % 60);
                          setEjercicioEditandoDescanso(item.id);
                        }}
                      >
                        <MaterialCommunityIcons
                          name="timer-outline"
                          size={13}
                          color={UI.accentPrimary}
                        />
                        <Text style={styles.textoPillDescanso}>
                          {formatearDescanso(descansoActual)}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.btnMenuOpciones}
                        onPress={() => setOpcionesEjercicioId(item.id)}
                      >
                        <MaterialCommunityIcons
                          name="dots-horizontal"
                          size={22}
                          color={UI.textSecondary}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* CABECERA DE LA TABLA DE SERIES */}
                  <View style={styles.filaHeaderTabla}>
                    <Text
                      style={[
                        styles.thTexto,
                        { width: 44, textAlign: "center" },
                      ]}
                    >
                      SET
                    </Text>
                    <Text
                      style={[styles.thTexto, { flex: 1, textAlign: "center" }]}
                    >
                      ANTERIOR
                    </Text>
                    <Text
                      style={[
                        styles.thTexto,
                        { width: 70, textAlign: "center" },
                      ]}
                    >
                      KG
                    </Text>
                    <Text
                      style={[
                        styles.thTexto,
                        { width: 70, textAlign: "center" },
                      ]}
                    >
                      REPS
                    </Text>
                    <Text
                      style={[
                        styles.thTexto,
                        { width: 46, textAlign: "center" },
                      ]}
                    >
                      ✓
                    </Text>
                  </View>

                  {/* FILAS DE SERIES */}
                  {item.series.map((serie: any, idx: number) => {
                    const anterior = obtenerSerieAnterior(item.nombre, idx);
                    const recordLogrado = esRecord(
                      serie.kg,
                      serie.reps,
                      anterior,
                    );

                    return (
                      <Swipeable
                        key={serie.id}
                        renderRightActions={() =>
                          renderBotonEliminarOculto(item.id, serie.id)
                        }
                      >
                        <View
                          style={[
                            styles.filaSerie,
                            serie.completada && styles.filaSerieCompletada,
                          ]}
                        >
                          <View style={styles.cajaNumeroSerie}>
                            <Text
                              style={[
                                styles.numeroSerieTexto,
                                serie.completada && { color: UI.accentSuccess },
                              ]}
                            >
                              {idx + 1}
                            </Text>
                          </View>

                          <View style={styles.cajaAnterior}>
                            <Text style={styles.textoAnteriorValor}>
                              {anterior
                                ? `${anterior.kg} kg × ${anterior.reps}`
                                : "—"}
                            </Text>
                          </View>

                          <TextInput
                            style={[
                              styles.inputLedger,
                              serie.completada && styles.inputLedgerCompletado,
                              inputEnfocado === `${serie.id}_kg` &&
                                styles.inputLedgerFoco,
                            ]}
                            placeholder="0"
                            placeholderTextColor={UI.textMuted}
                            keyboardType="numeric"
                            value={serie.kg}
                            onFocus={() => setInputEnfocado(`${serie.id}_kg`)}
                            onBlur={() => setInputEnfocado(null)}
                            onChangeText={(t) => {
                              if (serieConAlerta === serie.id)
                                setSerieConAlerta(null);
                              actualizarSerie(item.id, serie.id, "kg", t);
                            }}
                          />

                          <TextInput
                            style={[
                              styles.inputLedger,
                              serie.completada && styles.inputLedgerCompletado,
                              inputEnfocado === `${serie.id}_reps` &&
                                styles.inputLedgerFoco,
                              serieConAlerta === serie.id && {
                                borderColor: UI.accentWarning,
                              },
                            ]}
                            placeholder="0"
                            placeholderTextColor={UI.textMuted}
                            keyboardType="numeric"
                            value={serie.reps}
                            onFocus={() => setInputEnfocado(`${serie.id}_reps`)}
                            onBlur={() => setInputEnfocado(null)}
                            onChangeText={(t) => {
                              if (serieConAlerta === serie.id)
                                setSerieConAlerta(null);
                              actualizarSerie(item.id, serie.id, "reps", t);
                            }}
                            editable={!serie.completada}
                          />

                          <View style={styles.cajaAccionCheck}>
                            {rutinaActiva ? (
                              <TouchableOpacity
                                activeOpacity={0.7}
                                style={[
                                  styles.btnCheckLedger,
                                  serie.completada &&
                                    styles.btnCheckLedgerActivo,
                                  serieConAlerta === serie.id && {
                                    backgroundColor: UI.accentWarning,
                                    borderColor: UI.accentWarning,
                                  },
                                ]}
                                onPress={() => toggleSerie(item.id, serie.id)}
                              >
                                {serieConAlerta === serie.id ? (
                                  <MaterialCommunityIcons
                                    name="alert"
                                    size={16}
                                    color="#000"
                                  />
                                ) : serie.completada && recordLogrado ? (
                                  <MaterialCommunityIcons
                                    name="trophy"
                                    size={16}
                                    color="#000"
                                  />
                                ) : (
                                  <MaterialCommunityIcons
                                    name="check"
                                    size={16}
                                    color={
                                      serie.completada ? "#FFF" : UI.textMuted
                                    }
                                  />
                                )}
                              </TouchableOpacity>
                            ) : (
                              <View style={styles.placeholderCheck} />
                            )}
                          </View>
                        </View>
                      </Swipeable>
                    );
                  })}

                  {/* AGREGAR SERIE */}
                  <TouchableOpacity
                    style={styles.btnAgregarSerieFila}
                    onPress={() => {
                      const d = ejerciciosSeleccionados.map((e) =>
                        e.id === item.id
                          ? {
                              ...e,
                              series: [
                                ...e.series,
                                {
                                  id: Date.now().toString(),
                                  kg: "",
                                  reps: "",
                                  completada: false,
                                },
                              ],
                            }
                          : e,
                      );
                      setEjerciciosSeleccionados(d);
                      guardarRutina(d);
                    }}
                  >
                    <MaterialCommunityIcons
                      name="plus"
                      size={16}
                      color={UI.textSecondary}
                    />
                    <Text style={styles.textoAgregarSerieFila}>
                      Añadir serie
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            }}
          />

          {/* DOCK INFERIOR (Se oculta inteligentemente al escribir) */}
          {(activo || segundos > 0) && rutinaActiva && !tecladoVisible && (
            <View
              style={[
                styles.dockTimerFlotante,
                { paddingBottom: Math.max(insets.bottom, 16) + 8 },
              ]}
            >
              <View style={styles.dockTimerContenido}>
                <TouchableOpacity
                  style={styles.btnMicroAjuste}
                  onPress={() => ajustarDescanso(-15)}
                >
                  <Text style={styles.textoMicroAjuste}>-15</Text>
                </TouchableOpacity>

                <View style={styles.columnaTiempoDock}>
                  <Text style={styles.etiquetaDock}>DESCANSO</Text>
                  <Text
                    style={[
                      styles.numeroTimerDock,
                      !activo && { color: UI.textMuted },
                    ]}
                  >
                    {formatearDescanso(segundos)}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.btnMicroAjuste}
                  onPress={() => ajustarDescanso(15)}
                >
                  <Text style={styles.textoMicroAjuste}>+15</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.btnMicroAjuste}
                  onPress={() =>
                    setSegundos((s) => {
                      const n = s + 15;
                      if (activo) {
                        const nuevoFin = Date.now() + n * 1000; // <-- NUEVO
                        finDescansoRef.current = nuevoFin; // <-- NUEVO
                        if (n > 0) iniciarNotificacionDescanso(nuevoFin);
                        else cancelarNotificacionDescanso();
                        AsyncStorage.setItem(
                          "@descanso_activo",
                          JSON.stringify({ endTime: nuevoFin }),
                        );
                      }
                      return n;
                    })
                  }
                >
                  <Text style={styles.textoMicroAjuste}>+15</Text>
                </TouchableOpacity>

                <View style={styles.accionesDock}>
                  <TouchableOpacity
                    style={[
                      styles.btnPlayPausaDock,
                      !activo && { borderColor: UI.accentPrimary },
                    ]}
                    onPress={togglePausaDescanso}
                  >
                    <MaterialCommunityIcons
                      name={activo ? "pause" : "play"}
                      size={20}
                      color={!activo ? UI.accentPrimary : "#FFF"}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.btnOmitirDock}
                    onPress={() => {
                      finDescansoRef.current = null; // <-- NUEVO
                      cancelarNotificacionDescanso();
                      setSegundos(0);
                      setActivo(false);
                      Vibration.vibrate(50);
                      AsyncStorage.removeItem("@descanso_activo");
                    }}
                  >
                    <Text style={styles.textoBtnOmitirDock}>Saltar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {/* ======================================================== */}
          {/* MODALES DEL SISTEMA (REFINADOS) */}
          {/* ======================================================== */}

          {/* 1. OPCIONES DEL EJERCICIO */}
          <Modal
            animationType="fade"
            transparent={true}
            visible={!!opcionesEjercicioId}
            onRequestClose={() => setOpcionesEjercicioId(null)}
          >
            <View style={styles.backdropModal}>
              <View
                style={[
                  styles.sheetModal,
                  { paddingBottom: Math.max(insets.bottom, 16) + 16 },
                ]}
              >
                <View style={styles.handleSheet} />
                <Text style={styles.tituloSheet}>Opciones de ejercicio</Text>

                <TouchableOpacity
                  style={styles.opcionFilaSheet}
                  onPress={() => {
                    setOpcionesEjercicioId(null);
                    setModalReordenarVisible(true);
                  }}
                >
                  <MaterialCommunityIcons
                    name="swap-vertical"
                    size={20}
                    color={UI.textPrimary}
                  />
                  <Text style={styles.textoOpcionSheet}>
                    Reordenar ejercicios
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.opcionFilaSheet}
                  onPress={() => prepararReemplazo(opcionesEjercicioId!)}
                >
                  <MaterialCommunityIcons
                    name="sync"
                    size={20}
                    color={UI.textPrimary}
                  />
                  <Text style={styles.textoOpcionSheet}>
                    Reemplazar por otro
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.opcionFilaSheet, { borderBottomWidth: 0 }]}
                  onPress={() => eliminarEjercicio(opcionesEjercicioId!)}
                >
                  <MaterialCommunityIcons
                    name="trash-can-outline"
                    size={20}
                    color={UI.accentDanger}
                  />
                  <Text
                    style={[
                      styles.textoOpcionSheet,
                      { color: UI.accentDanger },
                    ]}
                  >
                    Eliminar ejercicio
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.btnCancelarSheet}
                  onPress={() => setOpcionesEjercicioId(null)}
                >
                  <Text style={styles.textoBtnCancelarSheet}>Cerrar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>

          {/* 2. REORDENAR */}
          <Modal
            animationType="slide"
            transparent={true}
            visible={modalReordenarVisible}
            onRequestClose={() => setModalReordenarVisible(false)}
          >
            <GestureHandlerRootView style={{ flex: 1 }}>
              <View style={styles.backdropModal}>
                <View
                  style={[
                    styles.sheetModalGrande,
                    { paddingBottom: Math.max(insets.bottom, 16) + 16 },
                  ]}
                >
                  <View style={styles.cabeceraModalStandard}>
                    <Text style={styles.tituloModalStandard}>
                      Organizar rutina
                    </Text>
                    <TouchableOpacity
                      onPress={() => setModalReordenarVisible(false)}
                    >
                      <Text style={styles.linkAccionAzul}>Listo</Text>
                    </TouchableOpacity>
                  </View>

                  <DraggableFlatList
                    data={ejerciciosSeleccionados}
                    onDragEnd={({ data }) => {
                      setEjerciciosSeleccionados(data);
                      guardarRutina(data);
                    }}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item, drag, isActive }) => (
                      <ScaleDecorator>
                        <TouchableOpacity
                          activeOpacity={1}
                          onLongPress={drag}
                          disabled={isActive}
                          style={[
                            styles.itemDragFila,
                            isActive && { backgroundColor: UI.bgPill },
                          ]}
                        >
                          <TouchableOpacity
                            style={styles.btnBorrarMini}
                            onPress={() => eliminarEjercicio(item.id)}
                          >
                            <MaterialCommunityIcons
                              name="minus"
                              size={16}
                              color={UI.accentDanger}
                            />
                          </TouchableOpacity>
                          <Text
                            style={styles.textoDragNombre}
                            numberOfLines={1}
                          >
                            {item.nombre}
                          </Text>
                          <TouchableOpacity
                            onPressIn={drag}
                            style={{ padding: 6 }}
                          >
                            <MaterialCommunityIcons
                              name="drag"
                              size={22}
                              color={UI.textMuted}
                            />
                          </TouchableOpacity>
                        </TouchableOpacity>
                      </ScaleDecorator>
                    )}
                  />
                </View>
              </View>
            </GestureHandlerRootView>
          </Modal>

          {/* 3. CATÁLOGO */}
          <Modal
            animationType="slide"
            transparent={false}
            visible={modalVisible}
            onRequestClose={() => {
              setModalVisible(false);
              setEjercicioAReemplazar(null);
            }}
          >
            <View
              style={[
                styles.pantallaModalCompleta,
                {
                  paddingTop: Math.max(insets.top, 20),
                  paddingBottom: Math.max(insets.bottom, 16),
                },
              ]}
            >
              <View style={styles.navBarCatalogo}>
                <TouchableOpacity
                  onPress={() => {
                    setModalVisible(false);
                    setEjercicioAReemplazar(null);
                  }}
                >
                  <Text style={styles.linkCancelar}>Cancelar</Text>
                </TouchableOpacity>

                <Text style={styles.tituloNavCatalogo}>
                  {ejercicioAReemplazar ? "Reemplazar ejercicio" : "Biblioteca"}
                </Text>

                <TouchableOpacity
                  onPress={() => {
                    setEjercicioEditandoId(null);
                    setNuevoNombreEjercicio("");
                    setNuevoMusculoEjercicio("Pecho");
                    setNuevoEquipamiento("Ninguno");
                    setNuevoMediaUrl("");
                    setNuevaDescripcion("");
                    setNuevosMusculosSecundarios([]);
                    setModalVisible(false);
                    setTimeout(() => setModalCrearEjercicioVisible(true), 300);
                  }}
                >
                  <Text style={styles.linkAccionAzul}>Crear</Text>
                </TouchableOpacity>
              </View>

              {/* Búsqueda */}
              <View style={styles.cajaInputBusqueda}>
                <MaterialCommunityIcons
                  name="magnify"
                  size={20}
                  color={UI.textMuted}
                />
                <TextInput
                  placeholder="Buscar por nombre..."
                  placeholderTextColor={UI.textMuted}
                  style={styles.inputBusqueda}
                  value={busquedaCatalog}
                  onChangeText={setBusquedaCatalog}
                />
              </View>

              {/* Chips de filtro horizontal */}
              <View style={styles.filaFiltrosHorizontal}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  <TouchableOpacity
                    style={[
                      styles.chipFiltro,
                      verMisEjercicios && styles.chipFiltroActivo,
                    ]}
                    onPress={() => setVerMisEjercicios(!verMisEjercicios)}
                  >
                    <Text
                      style={[
                        styles.textoChipFiltro,
                        verMisEjercicios && styles.textoChipFiltroActivo,
                      ]}
                    >
                      Mis ejercicios
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.chipFiltro,
                      filtroEquipamientoCat !== "Todo Equipamiento" &&
                        styles.chipFiltroActivo,
                    ]}
                    onPress={() => {
                      setBusquedaSubModal("");
                      setTipoSelectorAbierto("filtroEquipoCat");
                    }}
                  >
                    <Text
                      style={[
                        styles.textoChipFiltro,
                        filtroEquipamientoCat !== "Todo Equipamiento" &&
                          styles.textoChipFiltroActivo,
                      ]}
                    >
                      {filtroEquipamientoCat}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.chipFiltro,
                      filtroMusculoCat !== "Todos Músculos" &&
                        styles.chipFiltroActivo,
                    ]}
                    onPress={() => {
                      setBusquedaSubModal("");
                      setTipoSelectorAbierto("filtroMusculoCat");
                    }}
                  >
                    <Text
                      style={[
                        styles.textoChipFiltro,
                        filtroMusculoCat !== "Todos Músculos" &&
                          styles.textoChipFiltroActivo,
                      ]}
                    >
                      {filtroMusculoCat}
                    </Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>

              <FlatList
                data={ejerciciosFiltrados}
                keyExtractor={(e) => e.id}
                contentContainerStyle={{
                  paddingHorizontal: 16,
                  paddingBottom: 60 + Math.max(insets.bottom, 16),
                }}
                ListEmptyComponent={
                  <Text style={styles.textoVacio}>
                    No encontramos ejercicios con ese criterio.
                  </Text>
                }
                renderItem={({ item }) => {
                  const thumb = item.imagenUrl || item.gifUrl;
                  return (
                    <View style={styles.itemFilaCatalogo}>
                      <TouchableOpacity
                        style={styles.toqueEjercicioCatalogo}
                        onPress={() => agregarEjercicio(item)}
                      >
                        <View style={styles.miniaturaCatalogoContenedor}>
                          {thumb ? (
                            <Image
                              source={{ uri: thumb }}
                              style={{ width: "100%", height: "100%" }}
                            />
                          ) : (
                            <MaterialCommunityIcons
                              name="dumbbell"
                              size={20}
                              color={UI.textMuted}
                            />
                          )}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.nombreItemCatalogo}>
                            {item.nombre}
                          </Text>
                          <Text style={styles.subItemCatalogo}>
                            {item.musculo} • {item.equipamiento || "Sin equipo"}
                          </Text>
                        </View>
                      </TouchableOpacity>

                      {item.id.includes("custom") && (
                        <TouchableOpacity
                          style={styles.btnTachoCustom}
                          onPress={() => eliminarEjercicioDeDB(item.id)}
                        >
                          <MaterialCommunityIcons
                            name="trash-can-outline"
                            size={18}
                            color={UI.accentDanger}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                }}
              />
            </View>
          </Modal>

          {/* 4. SELECTOR DESLIZABLE (EQUIPO / MÚSCULO) */}
          <Modal
            animationType="slide"
            transparent={false}
            visible={!!tipoSelectorAbierto}
            onRequestClose={() => setTipoSelectorAbierto(null)}
          >
            <View
              style={[
                styles.pantallaModalCompleta,
                {
                  paddingTop: Math.max(insets.top, 20),
                  paddingBottom: Math.max(insets.bottom, 16),
                },
              ]}
            >
              <View style={styles.navBarCatalogo}>
                <TouchableOpacity onPress={() => setTipoSelectorAbierto(null)}>
                  <Text style={styles.linkCancelar}>Cerrar</Text>
                </TouchableOpacity>
                <Text style={styles.tituloNavCatalogo}>Seleccionar</Text>
                <View style={{ width: 44 }} />
              </View>

              <FlatList
                contentContainerStyle={{
                  paddingBottom: Math.max(insets.bottom, 16) + 24,
                }}
                data={(tipoSelectorAbierto === "equipamiento" ||
                tipoSelectorAbierto === "filtroEquipoCat"
                  ? EQUIPAMIENTO
                  : GRUPOS_MUSCULARES
                ).filter((item) =>
                  item.toLowerCase().includes(busquedaSubModal.toLowerCase()),
                )}
                keyExtractor={(item) => item}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.filaSeleccionSimple}
                    onPress={() => {
                      if (tipoSelectorAbierto === "equipamiento") {
                        setNuevoEquipamiento(item);
                        setTipoSelectorAbierto(null);
                      } else if (tipoSelectorAbierto === "primario") {
                        setNuevoMusculoEjercicio(item);
                        setTipoSelectorAbierto(null);
                      } else if (tipoSelectorAbierto === "secundario") {
                        toggleMusculoSecundario(item);
                      } else if (tipoSelectorAbierto === "filtroEquipoCat") {
                        setFiltroEquipamientoCat(item);
                        setTipoSelectorAbierto(null);
                      } else if (tipoSelectorAbierto === "filtroMusculoCat") {
                        setFiltroMusculoCat(item);
                        setTipoSelectorAbierto(null);
                      }
                    }}
                  >
                    <Text style={styles.textoOpcionSimple}>{item}</Text>
                    <MaterialCommunityIcons
                      name="chevron-right"
                      size={20}
                      color={UI.textMuted}
                    />
                  </TouchableOpacity>
                )}
              />
            </View>
          </Modal>

          {/* 5. MODAL DETALLE DE EJERCICIO */}
          <Modal
            animationType="fade"
            transparent={true}
            visible={!!ejercicioDetalle}
            onRequestClose={() => setEjercicioDetalle(null)}
          >
            <View style={styles.backdropModal}>
              <View
                style={[
                  styles.sheetDetalle,
                  { paddingBottom: Math.max(insets.bottom, 16) + 16 },
                ]}
              >
                <Text style={styles.tituloDetalleEjercicio}>
                  {ejercicioDetalle?.nombre}
                </Text>
                {(() => {
                  const media =
                    ejercicioDetalle?.gifUrl || ejercicioDetalle?.imagenUrl;
                  if (media)
                    return (
                      <Image
                        source={{ uri: media }}
                        style={styles.mediaDetalle}
                      />
                    );
                  return null;
                })()}

                {ejercicioDetalle?.descripcion ? (
                  <ScrollView style={{ maxHeight: 120, marginVertical: 12 }}>
                    <Text style={styles.cuerpoDescripcion}>
                      {ejercicioDetalle.descripcion}
                    </Text>
                  </ScrollView>
                ) : null}

                <TouchableOpacity
                  style={styles.btnCerrarGenerico}
                  onPress={() => setEjercicioDetalle(null)}
                >
                  <Text style={styles.textoBtnCerrarGenerico}>Entendido</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>

          {/* 6. MODAL EDITAR DESCANSO DE SERIE */}
          <Modal
            animationType="fade"
            transparent={true}
            visible={!!ejercicioEditandoDescanso}
            onRequestClose={() => setEjercicioEditandoDescanso(null)}
          >
            <View style={styles.backdropModal}>
              <View
                style={[
                  styles.sheetModal,
                  { paddingBottom: Math.max(insets.bottom, 16) + 16 },
                ]}
              >
                <Text style={styles.tituloSheet}>Tiempo de descanso</Text>
                <View style={styles.filaControladoresTiempo}>
                  <View style={styles.columnaStepper}>
                    <Text style={styles.labelStepper}>MINUTOS</Text>
                    <View style={styles.stepperBox}>
                      <TouchableOpacity
                        style={styles.btnStep}
                        onPress={() =>
                          setTempMinutos(Math.max(0, tempMinutos - 1))
                        }
                      >
                        <MaterialCommunityIcons
                          name="minus"
                          size={18}
                          color={UI.textPrimary}
                        />
                      </TouchableOpacity>
                      <Text style={styles.valorStep}>{tempMinutos}</Text>
                      <TouchableOpacity
                        style={styles.btnStep}
                        onPress={() => setTempMinutos(tempMinutos + 1)}
                      >
                        <MaterialCommunityIcons
                          name="plus"
                          size={18}
                          color={UI.textPrimary}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.columnaStepper}>
                    <Text style={styles.labelStepper}>SEGUNDOS</Text>
                    <View style={styles.stepperBox}>
                      <TouchableOpacity
                        style={styles.btnStep}
                        onPress={() =>
                          setTempSegundos(
                            tempSegundos === 0 ? 45 : tempSegundos - 15,
                          )
                        }
                      >
                        <MaterialCommunityIcons
                          name="minus"
                          size={18}
                          color={UI.textPrimary}
                        />
                      </TouchableOpacity>
                      <Text style={styles.valorStep}>{tempSegundos}</Text>
                      <TouchableOpacity
                        style={styles.btnStep}
                        onPress={() =>
                          setTempSegundos(
                            tempSegundos === 45 ? 0 : tempSegundos + 15,
                          )
                        }
                      >
                        <MaterialCommunityIcons
                          name="plus"
                          size={18}
                          color={UI.textPrimary}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.btnConfirmarTiempo}
                  onPress={guardarDescansoPersonalizado}
                >
                  <Text style={styles.textoConfirmarTiempo}>
                    Guardar descanso
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>

          {/* 7. MODAL TEMPORIZADOR PARALELO (HEADER) */}
          <Modal
            animationType="fade"
            transparent={true}
            visible={modalTimerGlobalVisible}
            onRequestClose={() => setModalTimerGlobalVisible(false)}
          >
            <View style={styles.backdropModal}>
              <View
                style={[
                  styles.sheetModal,
                  { paddingBottom: Math.max(insets.bottom, 16) + 16 },
                ]}
              >
                <Text style={styles.tituloSheet}>Temporizador adicional</Text>
                <View style={styles.filaControladoresTiempo}>
                  <View style={styles.columnaStepper}>
                    <Text style={styles.labelStepper}>MINUTOS</Text>
                    <View style={styles.stepperBox}>
                      <TouchableOpacity
                        style={styles.btnStep}
                        onPress={() =>
                          setTempGlobalMinutos(
                            Math.max(0, tempGlobalMinutos - 1),
                          )
                        }
                      >
                        <MaterialCommunityIcons
                          name="minus"
                          size={18}
                          color={UI.textPrimary}
                        />
                      </TouchableOpacity>
                      <Text style={styles.valorStep}>{tempGlobalMinutos}</Text>
                      <TouchableOpacity
                        style={styles.btnStep}
                        onPress={() =>
                          setTempGlobalMinutos(tempGlobalMinutos + 1)
                        }
                      >
                        <MaterialCommunityIcons
                          name="plus"
                          size={18}
                          color={UI.textPrimary}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.columnaStepper}>
                    <Text style={styles.labelStepper}>SEGUNDOS</Text>
                    <View style={styles.stepperBox}>
                      <TouchableOpacity
                        style={styles.btnStep}
                        onPress={() =>
                          setTempGlobalSegundos(
                            tempGlobalSegundos === 0
                              ? 45
                              : tempGlobalSegundos - 15,
                          )
                        }
                      >
                        <MaterialCommunityIcons
                          name="minus"
                          size={18}
                          color={UI.textPrimary}
                        />
                      </TouchableOpacity>
                      <Text style={styles.valorStep}>{tempGlobalSegundos}</Text>
                      <TouchableOpacity
                        style={styles.btnStep}
                        onPress={() =>
                          setTempGlobalSegundos(
                            tempGlobalSegundos === 45
                              ? 0
                              : tempGlobalSegundos + 15,
                          )
                        }
                      >
                        <MaterialCommunityIcons
                          name="plus"
                          size={18}
                          color={UI.textPrimary}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                <View style={{ flexDirection: "row", gap: 10, marginTop: 15 }}>
                  <TouchableOpacity
                    style={[
                      styles.btnConfirmarTiempo,
                      { flex: 1, backgroundColor: UI.bgPill },
                    ]}
                    onPress={() => setModalTimerGlobalVisible(false)}
                  >
                    <Text
                      style={[
                        styles.textoConfirmarTiempo,
                        { color: UI.textSecondary },
                      ]}
                    >
                      Cancelar
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.btnConfirmarTiempo, { flex: 1 }]}
                    onPress={iniciarTimerGlobal}
                  >
                    <Text style={styles.textoConfirmarTiempo}>Comenzar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>

          {/* 8. MODAL RESUMEN FINALIZACIÓN */}
          <Modal
            animationType="slide"
            transparent={false}
            visible={modalTerminarVisible}
            onRequestClose={() => {
              setModalTerminarVisible(false);
              setRutinaActiva(true);
            }}
          >
            <View
              style={[
                styles.pantallaModalCompleta,
                {
                  paddingTop: Math.max(insets.top, 20),
                  paddingBottom: Math.max(insets.bottom, 16),
                },
              ]}
            >
              <View style={styles.navBarCatalogo}>
                <TouchableOpacity
                  onPress={() => {
                    setModalTerminarVisible(false);
                    setRutinaActiva(true);
                  }}
                >
                  <Text style={styles.linkCancelar}>Volver</Text>
                </TouchableOpacity>
                <Text style={styles.tituloNavCatalogo}>Resumen de sesión</Text>
                <TouchableOpacity onPress={ejecutarFinalizacion}>
                  <Text style={styles.linkAccionAzul}>Guardar</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                style={{ padding: 20 }}
                contentContainerStyle={{
                  paddingBottom: 32 + Math.max(insets.bottom, 16),
                }}
              >
                <Text style={styles.tituloResumenRutina}>{rutina}</Text>

                <View style={styles.tarjetaStatsResumen}>
                  <View style={styles.statResumenBloque}>
                    <Text style={styles.labelStatResumen}>DURACIÓN</Text>
                    <Text
                      style={[
                        styles.valorStatResumen,
                        { color: UI.accentPrimary },
                      ]}
                    >
                      {formatearTiempoGlobal(tiempoGlobal)}
                    </Text>
                  </View>
                  <View style={styles.statResumenBloque}>
                    <Text style={styles.labelStatResumen}>VOLUMEN</Text>
                    <Text style={styles.valorStatResumen}>
                      {calcularVolumen()} kg
                    </Text>
                  </View>
                  <View style={styles.statResumenBloque}>
                    <Text style={styles.labelStatResumen}>SERIES</Text>
                    <Text style={styles.valorStatResumen}>
                      {calcularSeries()}
                    </Text>
                  </View>
                </View>

                {recordsLogrados > 0 && (
                  <View style={styles.bannerRecords}>
                    <MaterialCommunityIcons
                      name="trophy-variant"
                      size={20}
                      color={UI.accentGold}
                    />
                    <Text style={styles.textoBannerRecords}>
                      ¡Felicitaciones! Superaste {recordsLogrados} récord
                      {recordsLogrados > 1 ? "s" : ""} hoy.
                    </Text>
                  </View>
                )}

                <Text style={styles.seccionLabel}>NOTAS GENERALES</Text>
                <TextInput
                  style={styles.areaTextoNotas}
                  placeholder="Escribí sensaciones sobre pesos, energía o recuperación..."
                  placeholderTextColor={UI.textMuted}
                  multiline={true}
                  value={notasEntreno}
                  onChangeText={setNotasEntreno}
                />

                <TouchableOpacity
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    backgroundColor: UI.accentSoft,
                    borderWidth: 1,
                    borderColor: UI.accentPrimary,
                    paddingVertical: 13,
                    borderRadius: 12,
                    marginBottom: 16,
                  }}
                  onPress={() => setModalCompartirVisible(true)}
                >
                  <MaterialCommunityIcons
                    name="camera-outline"
                    size={20}
                    color={UI.accentPrimary}
                  />
                  <Text
                    style={{
                      color: UI.accentPrimary,
                      fontSize: 14,
                      fontWeight: "700",
                    }}
                  >
                    Crear foto del entreno
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.btnDescartarSesion}
                  onPress={descartarEntrenamiento}
                >
                  <MaterialCommunityIcons
                    name="close-circle-outline"
                    size={18}
                    color={UI.accentDanger}
                  />
                  <Text style={styles.textoDescartarSesion}>
                    Descartar entrenamiento
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </Modal>
          <ModalCompartirEntreno
            visible={modalCompartirVisible}
            onClose={() => setModalCompartirVisible(false)}
            rutinaNombre={String(rutina)}
            tiempoSegundos={tiempoGlobal}
            volumen={calcularVolumen()}
            series={calcularSeries()}
            ejerciciosCount={ejerciciosSeleccionados.length}
            records={recordsLogrados}
          />
        </View>
      </KeyboardAvoidingView>
    </GestureHandlerRootView>
  );
}

// ==========================================
// HELPERS FORMATO
// ==========================================
const formatearDescanso = (s: number) => {
  const mins = Math.floor(s / 60);
  const segs = s % 60;
  return `${mins}:${segs < 10 ? "0" : ""}${segs}`;
};

const formatearTiempoGlobal = (s: number) => {
  const horas = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const segs = s % 60;
  if (horas > 0) return `${horas}h ${mins}m`;
  return `${mins}m ${segs < 10 ? "0" : ""}${segs}s`;
};

// ==========================================
// ESTILOS MODERNOS (LINEAR / HIG SPEC)
// ==========================================
const createStyles = (UI: UIPalette) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: UI.bgApp,
  },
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
  contenedorTituloHeader: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 10,
  },
  tituloPrincipal: {
    fontSize: 16,
    fontWeight: "700",
    color: UI.textPrimary,
    letterSpacing: -0.3,
  },
  badgeEnVivo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  puntoPulsante: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: UI.accentSuccess,
  },
  textoEnVivo: {
    fontSize: 9,
    fontWeight: "800",
    color: UI.accentSuccess,
    letterSpacing: 0.5,
  },
  btnTimerHeaderPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: UI.bgCard,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    gap: 4,
  },
  btnTimerHeaderPillActivo: {
    borderColor: UI.accentPrimary,
    backgroundColor: "rgba(59, 130, 246, 0.1)",
  },
  textoTimerHeader: {
    color: UI.accentPrimary,
    fontSize: 13,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  btnTerminarHeader: {
    backgroundColor: UI.accentPrimary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
  },
  textoTerminarHeader: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "600",
  },
  metricasHud: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    backgroundColor: UI.bgCard,
    marginHorizontal: 16,
    marginVertical: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  columnaMetrica: {
    alignItems: "center",
  },
  labelMetrica: {
    fontSize: 10,
    fontWeight: "700",
    color: UI.textMuted,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  valorMetrica: {
    fontSize: 16,
    fontWeight: "700",
    color: UI.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  separadorMetrica: {
    width: 1,
    height: 24,
    backgroundColor: UI.borderSubtle,
  },
  btnIniciarGrande: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: UI.accentSuccess,
    marginHorizontal: 16,
    marginVertical: 12,
    paddingVertical: 14,
    borderRadius: 14,
  },
  textoBtnIniciar: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "700",
  },
  tarjetaEjercicio: {
    backgroundColor: "transparent",
    marginBottom: 24,
  },
  cabeceraTarjeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  identificadorEjercicio: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  avatarMiniatura: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFF",
  },
  avatarMiniaturaPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: UI.bgInput,
    justifyContent: "center",
    alignItems: "center",
  },
  nombreEjercicioTitulo: {
    fontSize: 16,
    fontWeight: "700",
    color: UI.accentPrimary,
  },
  inputNotasModerno: {
    fontSize: 12,
    color: UI.textSecondary,
    padding: 0,
    marginTop: 2,
  },
  accionesCabeceraEjercicio: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pillDescanso: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: UI.bgPill,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  textoPillDescanso: {
    fontSize: 11,
    fontWeight: "600",
    color: UI.textSecondary,
    fontVariant: ["tabular-nums"],
  },
  btnMenuOpciones: {
    padding: 4,
  },
  filaHeaderTabla: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: "transparent",
  },
  thTexto: {
    fontSize: 10,
    fontWeight: "800",
    color: UI.textMuted,
    letterSpacing: 0.5,
  },
  filaSerie: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: UI.borderSubtle,
  },
  filaSerieCompletada: {
    backgroundColor: UI.bgRowCompleted,
  },
  cajaNumeroSerie: {
    width: 44,
    alignItems: "center",
  },
  numeroSerieTexto: {
    fontSize: 13,
    fontWeight: "700",
    color: UI.textMuted,
  },
  cajaAnterior: {
    flex: 1,
    alignItems: "center",
  },
  textoAnteriorValor: {
    fontSize: 12,
    color: UI.textMuted,
    fontVariant: ["tabular-nums"],
  },
  inputLedger: {
    width: 70,
    height: 36,
    backgroundColor: UI.bgInput,
    borderRadius: 8,
    color: UI.textPrimary,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    marginHorizontal: 3,
    fontVariant: ["tabular-nums"],
  },
  inputLedgerCompletado: {
    backgroundColor: "transparent",
    borderColor: "transparent",
  },
  inputLedgerFoco: {
    borderColor: UI.borderFocus,
    borderWidth: 1.5,
  },
  cajaAccionCheck: {
    width: 46,
    alignItems: "center",
  },
  btnCheckLedger: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: UI.bgInput,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  btnCheckLedgerActivo: {
    backgroundColor: UI.accentSuccess,
    borderColor: UI.accentSuccess,
  },
  placeholderCheck: {
    width: 32,
    height: 32,
  },
  botonEliminarSwipe: {
    backgroundColor: UI.accentDanger,
    justifyContent: "center",
    alignItems: "center",
    width: 65,
    marginVertical: 4,
    borderRadius: 10,
  },
  btnAgregarSerieFila: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 16,
    marginTop: 10,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: UI.bgInput,
    gap: 6,
  },
  textoAgregarSerieFila: {
    fontSize: 13,
    fontWeight: "600",
    color: UI.textSecondary,
  },
  btnAgregarEjercicioDashed: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 16,
    marginVertical: 12,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: UI.accentPrimary,
    gap: 8,
    backgroundColor: "rgba(59, 130, 246, 0.04)",
  },
  textoBtnAgregarEjercicio: {
    fontSize: 14,
    fontWeight: "700",
    color: UI.accentPrimary,
  },
  dockTimerFlotante: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: UI.bgElevated,
    borderTopWidth: 1,
    borderTopColor: UI.borderSubtle,
    paddingHorizontal: 16,
    paddingTop: 10,
    elevation: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  dockTimerContenido: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  btnMicroAjuste: {
    backgroundColor: UI.bgCard,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  textoMicroAjuste: {
    color: UI.textPrimary,
    fontSize: 12,
    fontWeight: "700",
  },
  columnaTiempoDock: {
    alignItems: "center",
  },
  etiquetaDock: {
    fontSize: 9,
    fontWeight: "800",
    color: UI.textMuted,
    letterSpacing: 0.6,
  },
  numeroTimerDock: {
    fontSize: 26,
    fontWeight: "900",
    color: UI.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  accionesDock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  btnPlayPausaDock: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: UI.bgCard,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  btnOmitirDock: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  textoBtnOmitirDock: {
    color: UI.accentDanger,
    fontSize: 12,
    fontWeight: "700",
  },
  backdropModal: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: UI.modalBackdrop,
  },
  sheetModal: {
    backgroundColor: UI.bgCard,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
    borderTopWidth: 1,
    borderTopColor: UI.borderSubtle,
  },
  sheetModalGrande: {
    backgroundColor: UI.bgCard,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    height: "75%",
    borderTopWidth: 1,
    borderTopColor: UI.borderSubtle,
  },
  handleSheet: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: UI.borderSubtle,
    alignSelf: "center",
    marginBottom: 16,
  },
  tituloSheet: {
    fontSize: 15,
    fontWeight: "700",
    color: UI.textPrimary,
    textAlign: "center",
    marginBottom: 20,
  },
  opcionFilaSheet: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: UI.borderSubtle,
    gap: 12,
  },
  textoOpcionSheet: {
    fontSize: 14,
    fontWeight: "600",
    color: UI.textPrimary,
  },
  btnCancelarSheet: {
    marginTop: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: UI.bgInput,
    alignItems: "center",
  },
  textoBtnCancelarSheet: {
    fontSize: 14,
    fontWeight: "600",
    color: UI.textSecondary,
  },
  cabeceraModalStandard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: UI.borderSubtle,
    marginBottom: 10,
  },
  tituloModalStandard: {
    fontSize: 16,
    fontWeight: "700",
    color: UI.textPrimary,
  },
  linkAccionAzul: {
    color: UI.accentPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  linkCancelar: {
    color: UI.accentDanger,
    fontSize: 14,
    fontWeight: "600",
  },
  itemDragFila: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: UI.borderSubtle,
    gap: 12,
  },
  btnBorrarMini: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  textoDragNombre: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: UI.textPrimary,
  },
  pantallaModalCompleta: {
    flex: 1,
    backgroundColor: UI.bgApp,
  },
  navBarCatalogo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: UI.borderSubtle,
  },
  tituloNavCatalogo: {
    fontSize: 15,
    fontWeight: "700",
    color: UI.textPrimary,
  },
  cajaInputBusqueda: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: UI.bgCard,
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    gap: 8,
  },
  inputBusqueda: {
    flex: 1,
    fontSize: 14,
    color: UI.textPrimary,
  },
  filaFiltrosHorizontal: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  chipFiltro: {
    backgroundColor: UI.bgCard,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  chipFiltroActivo: {
    backgroundColor: UI.accentSoft,
    borderColor: UI.accentPrimary,
  },
  textoChipFiltro: {
    fontSize: 12,
    fontWeight: "600",
    color: UI.textSecondary,
  },
  textoChipFiltroActivo: {
    color: UI.accentPrimary,
  },
  itemFilaCatalogo: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: UI.borderSubtle,
  },
  toqueEjercicioCatalogo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  miniaturaCatalogoContenedor: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: UI.bgCard,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  nombreItemCatalogo: {
    fontSize: 14,
    fontWeight: "600",
    color: UI.textPrimary,
  },
  subItemCatalogo: {
    fontSize: 12,
    color: UI.textMuted,
    marginTop: 2,
  },
  btnTachoCustom: {
    padding: 8,
  },
  textoVacio: {
    textAlign: "center",
    color: UI.textMuted,
    fontSize: 13,
    marginTop: 30,
  },
  filaSeleccionSimple: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: UI.borderSubtle,
  },
  textoOpcionSimple: {
    fontSize: 15,
    fontWeight: "600",
    color: UI.textPrimary,
  },
  sheetDetalle: {
    backgroundColor: UI.bgCard,
    width: "88%",
    borderRadius: 20,
    padding: 20,
    alignSelf: "center",
    marginVertical: "auto",
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  tituloDetalleEjercicio: {
    fontSize: 17,
    fontWeight: "700",
    color: UI.textPrimary,
    marginBottom: 12,
  },
  mediaDetalle: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    backgroundColor: UI.bgInput,
    marginBottom: 12,
  },
  cuerpoDescripcion: {
    fontSize: 13,
    color: UI.textSecondary,
    lineHeight: 20,
  },
  btnCerrarGenerico: {
    backgroundColor: UI.bgInput,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  textoBtnCerrarGenerico: {
    fontSize: 13,
    fontWeight: "600",
    color: UI.textPrimary,
  },
  filaControladoresTiempo: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginVertical: 12,
  },
  columnaStepper: {
    alignItems: "center",
  },
  labelStepper: {
    fontSize: 10,
    fontWeight: "700",
    color: UI.textMuted,
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  stepperBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: UI.bgInput,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  btnStep: {
    padding: 10,
  },
  valorStep: {
    fontSize: 18,
    fontWeight: "700",
    color: UI.textPrimary,
    width: 40,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  btnConfirmarTiempo: {
    backgroundColor: UI.accentPrimary,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  },
  textoConfirmarTiempo: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "600",
  },
  tituloResumenRutina: {
    fontSize: 22,
    fontWeight: "800",
    color: UI.textPrimary,
    marginBottom: 16,
  },
  tarjetaStatsResumen: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: UI.bgCard,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    marginBottom: 16,
  },
  statResumenBloque: {
    alignItems: "center",
  },
  labelStatResumen: {
    fontSize: 10,
    fontWeight: "700",
    color: UI.textMuted,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  valorStatResumen: {
    fontSize: 16,
    fontWeight: "700",
    color: UI.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  bannerRecords: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(245, 158, 11, 0.1)",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.2)",
    gap: 10,
    marginBottom: 16,
  },
  textoBannerRecords: {
    flex: 1,
    color: UI.accentGold,
    fontSize: 13,
    fontWeight: "600",
  },
  seccionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: UI.textMuted,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  areaTextoNotas: {
    backgroundColor: UI.bgCard,
    color: UI.textPrimary,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    minHeight: 80,
    textAlignVertical: "top",
    fontSize: 13,
    marginBottom: 24,
  },
  btnDescartarSesion: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
  },
  textoDescartarSesion: {
    color: UI.accentDanger,
    fontSize: 13,
    fontWeight: "600",
  },
});
