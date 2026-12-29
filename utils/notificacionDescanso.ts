import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";

const CANAL_PROGRESO = "tracker_descanso_progreso";
const CANAL_FIN = "tracker_descanso_fin";
const ID_PROGRESO = "descanso_en_curso";
const ID_FIN = "descanso_terminado";
export const KEY_ESTADO_DESCANSO = "@tracker_estado_descanso";

export type EstadoDescansoNotif = {
  activo: boolean;
  pausado: boolean;
  finTimestamp: number;
  segundosRestantes: number;
};

function obtenerNotifee() {
  if (Constants.appOwnership === "expo") return null;
  try {
    return require("@notifee/react-native");
  } catch {
    return null;
  }
}

function formatearMMSS(seg: number) {
  const s = Math.max(0, Math.floor(seg));
  const min = Math.floor(s / 60);
  const rem = s % 60;
  return `${min}:${rem < 10 ? "0" : ""}${rem}`;
}

export async function pedirPermisoNotificaciones() {
  const mod = obtenerNotifee();
  if (!mod) return;
  const notifee = mod.default;
  const { AndroidImportance } = mod;

  await notifee.requestPermission();

  await notifee.createChannel({
    id: CANAL_PROGRESO,
    name: "Descanso en curso",
    importance: AndroidImportance.LOW, // Sin sonido cada vez que actualizás +15s/-15s
    vibration: false,
  });

  await notifee.createChannel({
    id: CANAL_FIN,
    name: "Fin de descanso",
    importance: AndroidImportance.HIGH,
    sound: "default",
    vibration: true,
  });
}

export async function iniciarNotificacionDescanso(segundos: number) {
  const segLimpios = Math.max(1, Math.round(segundos));
  const finTimestamp = Date.now() + segLimpios * 1000;

  const estado: EstadoDescansoNotif = {
    activo: true,
    pausado: false,
    finTimestamp,
    segundosRestantes: segLimpios,
  };
  await AsyncStorage.setItem(KEY_ESTADO_DESCANSO, JSON.stringify(estado));

  const mod = obtenerNotifee();
  if (!mod) return;
  const notifee = mod.default;
  const { AndroidImportance, TriggerType } = mod;

  // 1. Cancelamos la alarma vieja antes de programar la nueva
  await notifee.cancelNotification(ID_FIN);

  // 2. Mostramos/actualizamos la notificación fija con cuenta regresiva y 3 botones
  await notifee.displayNotification({
    id: ID_PROGRESO,
    title: "TRACKER • Descanso",
    body: "Toca para volver a tu rutina",
    android: {
      channelId: CANAL_PROGRESO,
      importance: AndroidImportance.LOW,
      ongoing: true,
      autoCancel: false,
      onlyAlertOnce: true,
      showChronometer: true,
      chronometerDirection: "down",
      timestamp: finTimestamp,
      pressAction: { id: "default" },
      actions: [
        { title: "-15s", pressAction: { id: "restar_15" } },
        { title: "Pausar", pressAction: { id: "pausar" } },
        { title: "+15s", pressAction: { id: "sumar_15" } },
      ],
    },
  });

  // 3. Reprogramamos la alerta exacta de cuando termina
  await notifee.createTriggerNotification(
    {
      id: ID_FIN,
      title: "¡Descanso terminado!",
      body: "Volvé a tu siguiente serie en TRACKER.",
      android: {
        channelId: CANAL_FIN,
        importance: AndroidImportance.HIGH,
        pressAction: { id: "default" },
      },
    },
    {
      type: TriggerType.TIMESTAMP,
      timestamp: finTimestamp,
      alarmManager: { allowWhileIdle: true },
    },
  );
}

export async function pausarNotificacionDescanso(segundosRestantes: number) {
  const segLimpios = Math.max(1, Math.round(segundosRestantes));
  const estado: EstadoDescansoNotif = {
    activo: true,
    pausado: true,
    finTimestamp: 0,
    segundosRestantes: segLimpios,
  };
  await AsyncStorage.setItem(KEY_ESTADO_DESCANSO, JSON.stringify(estado));

  const mod = obtenerNotifee();
  if (!mod) return;
  const notifee = mod.default;
  const { AndroidImportance } = mod;

  // Cancelamos la alarma final mientras está en pausa
  await notifee.cancelNotification(ID_FIN);

  // Mostramos el tiempo congelado (sin cronómetro activo) y botón "Reanudar"
  await notifee.displayNotification({
    id: ID_PROGRESO,
    title: `TRACKER • En pausa (${formatearMMSS(segLimpios)})`,
    body: "Tocá Reanudar para seguir contando",
    android: {
      channelId: CANAL_PROGRESO,
      importance: AndroidImportance.LOW,
      ongoing: true,
      autoCancel: false,
      onlyAlertOnce: true,
      showChronometer: false,
      pressAction: { id: "default" },
      actions: [
        { title: "-15s", pressAction: { id: "restar_15" } },
        { title: "Reanudar", pressAction: { id: "reanudar" } },
        { title: "+15s", pressAction: { id: "sumar_15" } },
      ],
    },
  });
}

export async function cancelarNotificacionDescanso() {
  await AsyncStorage.removeItem(KEY_ESTADO_DESCANSO);

  const mod = obtenerNotifee();
  if (!mod) return;
  const notifee = mod.default;

  await notifee.cancelNotification(ID_PROGRESO);
  await notifee.cancelNotification(ID_FIN);
}

// Procesa los botones (-15s, Pausar, Reanudar, +15s) tanto en primer como en segundo plano
export async function manejarAccionNotificacion(
  actionId?: string,
): Promise<EstadoDescansoNotif | null> {
  if (
    !actionId ||
    !["restar_15", "sumar_15", "pausar", "reanudar"].includes(actionId)
  ) {
    return null;
  }

  const raw = await AsyncStorage.getItem(KEY_ESTADO_DESCANSO);
  if (!raw) return null;

  const estado: EstadoDescansoNotif = JSON.parse(raw);
  const actuales = estado.pausado
    ? estado.segundosRestantes
    : Math.max(0, Math.ceil((estado.finTimestamp - Date.now()) / 1000));

  if (actionId === "pausar") {
    await pausarNotificacionDescanso(actuales);
  } else if (actionId === "reanudar") {
    await iniciarNotificacionDescanso(actuales);
  } else if (actionId === "sumar_15") {
    const nuevo = actuales + 15;
    if (estado.pausado) await pausarNotificacionDescanso(nuevo);
    else await iniciarNotificacionDescanso(nuevo);
  } else if (actionId === "restar_15") {
    const nuevo = actuales - 15;
    if (nuevo <= 0) {
      await cancelarNotificacionDescanso();
      return {
        activo: false,
        pausado: false,
        finTimestamp: 0,
        segundosRestantes: 0,
      };
    }
    if (estado.pausado) await pausarNotificacionDescanso(nuevo);
    else await iniciarNotificacionDescanso(nuevo);
  }

  const actualizado = await AsyncStorage.getItem(KEY_ESTADO_DESCANSO);
  return actualizado ? JSON.parse(actualizado) : null;
}
