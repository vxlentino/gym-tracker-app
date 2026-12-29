<div align="center">
  <img src="./assets/images/repx-icon.png" alt="Logo de Repx" width="110" />
  <h1>Repx</h1>
  <p>
    Aplicación móvil <strong>offline-first</strong> para el registro de entrenamiento de fuerza e hipertrofia.<br />
    Combina gestión completa de rutinas, cronómetros nativos en segundo plano y un Coach IA basado en evidencia científica.
  </p>

  <p>
    <img src="https://img.shields.io/badge/React_Native-0.86-61DAFB?style=flat-square&logo=react&logoColor=000000" alt="React Native" />
    <img src="https://img.shields.io/badge/Expo-SDK_57-000020?style=flat-square&logo=expo&logoColor=FFFFFF" alt="Expo" />
    <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=FFFFFF" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Android-EAS_Build-3DDC84?style=flat-square&logo=android&logoColor=000000" alt="Android EAS Build" />
    <img src="https://img.shields.io/badge/Gemini_API-REST_JSON-4285F4?style=flat-square&logo=googlegemini&logoColor=FFFFFF" alt="Gemini API" />
  </p>
</div>

---

## Funcionalidades principales

- **Entrenamiento y rutinas en vivo:** Organización por carpetas, biblioteca de ejercicios con creación personalizada, carga de series/pesos/notas, reordenamiento _drag & drop_, detección automática de récords personales (PRs) y duración de sesión con pausa al abrir el resumen.
- **Descanso nativo en segundo plano:** Temporizador persistente con notificaciones interactivas en Android (`-15s`, `Pausar / Reanudar`, `+15s`) y alarma exacta sincronizada bidireccionalmente con la app.
- **Coach IA (pestaña Personal):** Interfaz estilo chat para resolver dudas con base científica o pedir/editar planes en vivo, separada de la vista **Mi Plan** (Entrenamiento y Alimentación con macros y dos opciones por comida) y sincronización opcional hacia la pestaña **Rutinas**.
- **Tarjetas compartibles en 2K:** Generador de pósters del entrenamiento en `1440×2560 px` con carga de foto desde cámara o galería, estilos **Clásico** y **Neón**, y guardado directo en la galería de Android.
- **Seguimiento, perfil y apariencia:** Perfil editable con foto propia, métricas agregadas, calendario/historial, registro de medidas corporales, soporte nativo de **Tema Oscuro (OLED `#000000`) / Claro** y adaptación de Safe Area para navegación por gestos y barra de 3 botones.

---

## Capturas de pantalla

<!--
  Cómo completar esta sección:
  Guardá las capturas dentro de ./docs/screenshots/ con estos nombres:
  - rutina.png: Sesión de entrenamiento activa (series, PRs y dock inferior de descanso).
  - coach-ia.png: Pestaña Personal mostrando el chat del Coach IA o la vista Mi Plan.
  - compartir.png: Modal "Crear foto" con vista previa 9:16 (Estilo Clásico o Neón).
  - perfil-ajustes.png: Pantalla de Perfil o Ajustes mostrando el selector de tema Claro/Oscuro.
-->

|                                Rutina en vivo                                |                                 Coach IA                                 |                                 Crear foto                                  |                                Perfil                                |                                Ajustes                                 |
| :--------------------------------------------------------------------------: | :----------------------------------------------------------------------: | :-------------------------------------------------------------------------: | :------------------------------------------------------------------: | :--------------------------------------------------------------------: |
| <img src="./docs/screenshots/rutina.png" alt="Rutina en vivo" width="170" /> | <img src="./docs/screenshots/coach-ia.png" alt="Coach IA" width="170" /> | <img src="./docs/screenshots/compartir.png" alt="Crear foto" width="170" /> | <img src="./docs/screenshots/perfil.png" alt="Perfil" width="170" /> | <img src="./docs/screenshots/ajustes.png" alt="Ajustes" width="170" /> |

---

## Stack tecnológico

| Tecnología / Librería                          | Rol en Repx                                                                                                                              |
| :--------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- |
| **TypeScript (`~6.0.3`)**                      | Tipado estricto de pantallas, contratos de IA (`PlanIAGenerado`, `RespuestaChatIA`), estado de notificaciones y paletas de tema.         |
| **React Native (`0.86.3`) + React (`19.2.3`)** | Base nativa de la interfaz, gestos, listas y renderizado móvil con React Compiler habilitado.                                            |
| **Expo SDK 57 + Expo Router (`~57.0.21`)**     | Navegación basada en archivos (`(tabs)` + pantallas de stack) con rutas tipadas y configuración de plugins nativos.                      |
| **AsyncStorage (`2.2.0`)**                     | Almacenamiento local _offline-first_ para rutinas, historial, medidas, perfil, tema, estado de descanso y planes de la IA.               |
| **Notifee (`@notifee/react-native ^9.1.8`)**   | Notificación persistente con cronómetro regresivo, acciones interactivas en segundo plano y alarma exacta al finalizar el descanso.      |
| **Gemini REST API (`gemini-3.5-flash-lite`)**  | Motor del Coach IA con `responseMimeType: "application/json"`, reintento ante `503` y respuestas estructuradas con base científica.      |
| **react-native-view-shot (`5.1.0`)**           | Captura del póster de resumen del entrenamiento en formato PNG a resolución 2K (`1440×2560 px`).                                         |
| **expo-image-picker (`~57.0.18`)**             | Selección de fotos para el avatar del perfil, ejercicios personalizados y fondo de la tarjeta compartible.                               |
| **expo-media-library (`~57.0.5`)**             | Guardado directo de las imágenes generadas en la galería de Android con permisos granulares de fotos.                                    |
| **ThemeContext (`context/ThemeContext.tsx`)**  | Contexto propio de tema Claro / Oscuro (OLED `#000000` por defecto) con persistencia local y paletas centralizadas en `constants/ui.ts`. |
| **react-native-safe-area-context (`~57.0.0`)** | Ajuste dinámico de TabBar, headers, docks flotantes y modales en dispositivos con notch, gestos o barra clásica de 3 botones.            |
| **EAS Build**                                  | Generación de builds nativos de Android (`.apk` en perfil `preview` y build de producción) con inyección segura de variables de entorno. |

---

## Arquitectura del proyecto

```text
.
├── app/
│   ├── _layout.tsx                  # Root layout: SafeAreaProvider, ThemeProvider, Stack y handler de Notifee en background
│   ├── (tabs)/
│   │   ├── _layout.tsx              # Bottom TabBar dinámica adaptada a Safe Area y tema activo
│   │   ├── index.tsx                # Gestión de carpetas y rutinas
│   │   ├── personal.tsx             # Coach IA: vista Chat, vista Mi Plan y modal de datos físicos
│   │   └── perfil.tsx               # Perfil editable (foto/nombre), resumen de rendimiento y accesos rápidos
│   ├── [rutina].tsx                 # Sesión de entrenamiento activa, series, PRs, descanso y resumen final
│   ├── ajustes.tsx                  # Configuración de perfil, selector de tema Claro/Oscuro y versión
│   ├── calendario.tsx               # Historial cronológico de entrenamientos guardados
│   ├── catalogo.tsx                 # Biblioteca de ejercicios y creación/edición de ejercicios propios
│   ├── estadisticas.tsx             # Métricas acumuladas (volumen, tiempo total, mejor sesión y promedios)
│   └── medidas.tsx                  # Registro y evolución de medidas corporales
├── components/
│   └── ModalCompartirEntreno.tsx    # Editor y exportador 2K (1440×2560) de tarjetas compartibles Clásico / Neón
├── constants/
│   └── ui.ts                        # Paletas DARK_UI (OLED #000000), LIGHT_UI y tipo UIPalette
├── context/
│   └── ThemeContext.tsx             # Provider y hook useTheme() con persistencia del tema elegido
├── utils/
│   ├── iaTracker.ts                 # Cliente REST de Gemini con salida JSON estructurada, reintentos y normalización
│   └── notificacionDescanso.ts      # Canales, notificaciones interactivas y alarma exacta de descanso con Notifee
├── ejercicios.ts                    # Catálogo base de ejercicios, grupos musculares y equipamiento
└── assets/images/repx-icon.png      # Ícono principal y splash de Repx
```

---

## Decisiones técnicas destacadas

- **Arquitectura _offline-first_ con cronómetros basados en timestamps:** Toda la app funciona sin conexión usando `AsyncStorage`, y tanto la duración de la sesión como los temporizadores de descanso se recalculan contra `Date.now()` para sobrevivir a bloqueos de pantalla o cambios de app sin desfasarse.
- **Salida JSON estructurada y resguardo post-parseo en el Coach IA:** `utils/iaTracker.ts` solicita a Gemini un contrato fijo (`{ respuesta, huboCambio, planActualizado }`), limpia posibles bloques markdown antes de parsear y preserva automáticamente la sección no modificada (`entrenamiento` o `nutricion`) cuando el usuario edita o genera planes parciales.
- **Credenciales desacopladas del código fuente:** La API key de Gemini se lee desde `EXPO_PUBLIC_GEMINI_API_KEY` vía `.env` (ignorado por Git) en desarrollo local y se inyecta mediante secretos/variables de entorno en EAS Build.
- **Safe Area y tema propio compatibles con EAS Build:** El cambio de tema se resolvió con un `ThemeContext` liviano y `SafeAreaProvider` en la raíz, evitando acoplarse a APIs internas de navegación restringidas en builds nativos de Expo.

---

## Instalación, ejecución local y build de Android

### Requisitos previos

- Node.js 20+ y npm
- Una API key gratuita de [Google AI Studio (Gemini)](https://aistudio.google.com/)
- Cuenta de Expo / EAS CLI (solo si querés compilar el APK)

### 1. Ejecutar en local

```bash
# 1. Clonar el repositorio
git clone https://github.com/vxlentino/gym-tracker-app.git
cd gym-tracker-app

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# Editá .env y reemplazá tu_api_key_aqui por tu clave real de Gemini

# 4. Iniciar el servidor de desarrollo limpiando caché
npx expo start -c
```

### 2. Generar APK instalable para Android (EAS Build)

```bash
npx eas-cli build -p android --profile preview
```

> **Nota sobre Expo Go vs. Build nativo (APK):** Las notificaciones interactivas en segundo plano con `@notifee/react-native` y el guardado directo de imágenes en la galería de Android requieren módulos nativos que **no están disponibles en Expo Go**. Para probar esas funciones al 100%, generá e instalá el APK con el perfil `preview`.

---

## Autor

**Valentino Carrazana Falcone**  
GitHub: [@vxlentino](https://github.com/vxlentino)
