import Constants from "expo-constants";
import { Platform } from "react-native";

const ID_CRONOMETRO = "descanso-en-vivo";
const ID_ALARMA_FIN = "descanso-finalizado";
const CANAL_VIVO = "canal-descanso-vivo";
const CANAL_FIN = "canal-descanso-fin";

// Carga Notifee solo si estamos en un APK / Development Build (evita crasheos en Expo Go)
function obtenerNotifee() {
  if (Constants.appOwnership === "expo") return null;
  try {
    return require("@notifee/react-native");
  } catch {
    return null;
  }
}

export async function pedirPermisosNotificacion() {
  const mod = obtenerNotifee();
  if (!mod) return;
  const notifee = mod.default;

  await notifee.requestPermission();

  if (Platform.OS === "android") {
    // Canal silencioso para la cuenta regresiva en vivo
    await notifee.createChannel({
      id: CANAL_VIVO,
      name: "Descanso en curso",
      importance: mod.AndroidImportance.LOW,
    });

    // Canal con sonido y vibración para cuando termina el descanso
    await notifee.createChannel({
      id: CANAL_FIN,
      name: "Fin de descanso",
      importance: mod.AndroidImportance.HIGH,
      sound: "default",
      vibration: true,
    });
  }
}

export async function iniciarNotificacionDescanso(
  endTime: number,
  nombreEjercicio: string = "Descanso",
) {
  const mod = obtenerNotifee();
  if (!mod) return;
  const notifee = mod.default;

  // Limpiamos cualquier notificación anterior antes de crear la nueva
  await cancelarNotificacionDescanso();

  // 1. Notificación fija en la barra superior contando hacia atrás
  await notifee.displayNotification({
    id: ID_CRONOMETRO,
    title: `Descanso • ${nombreEjercicio}`,
    body: "Toca para volver a TRACKER",
    android: {
      channelId: CANAL_VIVO,
      ongoing: true, // No se borra por accidente al limpiar notificaciones
      autoCancel: false,
      onlyAlertOnce: true,
      showChronometer: true,
      chronometerDirection: "down",
      timestamp: endTime,
      pressAction: { id: "default" },
    },
  });

  // 2. Alarma exacta cuando llega a 0:00 (incluso con pantalla bloqueada)
  const settings = await notifee.getNotificationSettings();
  const tieneAlarmaExacta =
    settings.android?.alarm === mod.AndroidNotificationSetting.ENABLED;

  await notifee.createTriggerNotification(
    {
      id: ID_ALARMA_FIN,
      title: "¡Descanso terminado!",
      body: `A darle con la siguiente serie de ${nombreEjercicio}.`,
      android: {
        channelId: CANAL_FIN,
        pressAction: { id: "default" },
        sound: "default",
      },
    },
    {
      type: mod.TriggerType.TIMESTAMP,
      timestamp: endTime,
      alarmManager: tieneAlarmaExacta ? { allowWhileIdle: true } : false,
    },
  );
}

export async function cancelarNotificacionDescanso() {
  const mod = obtenerNotifee();
  if (!mod) return;
  const notifee = mod.default;

  await notifee.cancelNotification(ID_CRONOMETRO);
  await notifee.cancelTriggerNotification(ID_ALARMA_FIN);
}
