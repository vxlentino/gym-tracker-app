import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  GestureHandlerRootView,
  Swipeable,
} from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { UIPalette } from "../../constants/ui";
import { useTheme } from "../../context/ThemeContext";

import { useFocusEffect } from "expo-router";
import { useCallback } from "react";

export default function HomeScreen() {
  const { ui: UI } = useTheme();
  const styles = useMemo(() => createStyles(UI), [UI]);
  const [carpetas, setCarpetas] = useState<any[]>([]);
  const [modalCarpetaVisible, setModalCarpetaVisible] = useState(false);
  const [nombreNuevaCarpeta, setNombreNuevaCarpeta] = useState("");
  const [modalRutinaVisible, setModalRutinaVisible] = useState(false);
  const [nombreNuevaRutina, setNombreNuevaRutina] = useState("");
  const [carpetaDestinoId, setCarpetaDestinoId] = useState<string | null>(null);

  const [opcionesCarpetaId, setOpcionesCarpetaId] = useState<string | null>(
    null,
  );
  const [opcionesRutinaSeleccionada, setOpcionesRutinaSeleccionada] = useState<{
    idCarpeta: string;
    nombreRutina: string;
  } | null>(null);
  const [rutinaAEditar, setRutinaAEditar] = useState<{
    idCarpeta: string;
    nombreRutina: string;
  } | null>(null);

  const [modalEditarCarpetaVisible, setModalEditarCarpetaVisible] =
    useState(false);
  const [nuevoNombreEdicionCarpeta, setNuevoNombreEdicionCarpeta] =
    useState("");
  const [carpetaAEditarId, setCarpetaAEditarId] = useState<string | null>(null);

  const [modalEditarRutinaVisible, setModalEditarRutinaVisible] =
    useState(false);
  const [nuevoNombreEdicionRutina, setNuevoNombreEdicionRutina] = useState("");

  const [modalNombreVisible, setModalNombreVisible] = useState(false);
  const [inputNombre, setInputNombre] = useState("");

  const [modalEliminarVisible, setModalEliminarVisible] = useState(false);
  const [itemAEliminar, setItemAEliminar] = useState<{
    tipo: "carpeta" | "rutina";
    idCarpeta: string;
    nombreRutina?: string;
    nombreMostrar: string;
  } | null>(null);

  const router = useRouter();
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      cargarDatos();
    }, []),
  );

  const cargarDatos = async () => {
    try {
      const nombreGuardado = await AsyncStorage.getItem("@nombre_usuario");
      if (!nombreGuardado) setModalNombreVisible(true);

      const datosV2 = await AsyncStorage.getItem("@gym_carpetas_v2");
      if (datosV2 !== null) {
        setCarpetas(JSON.parse(datosV2));
      } else {
        const datosV1 = await AsyncStorage.getItem("@mis_carpetas");
        if (datosV1 !== null) {
          const rutinasV1 = JSON.parse(datosV1);
          const carpetaMigrada = {
            id: "carpeta_migrada",
            nombre: "Mis Rutinas Antiguas",
            rutinas: rutinasV1,
            expandida: true,
          };
          setCarpetas([carpetaMigrada]);
          await AsyncStorage.setItem(
            "@gym_carpetas_v2",
            JSON.stringify([carpetaMigrada]),
          );
        }
      }
    } catch (error) {
      console.error(error);
    }
  };

  const guardarNombre = async () => {
    if (inputNombre.trim() !== "") {
      await AsyncStorage.setItem("@nombre_usuario", inputNombre.trim());
      setModalNombreVisible(false);
    }
  };

  const guardarCarpetas = async (nuevasCarpetas: any[]) => {
    try {
      await AsyncStorage.setItem(
        "@gym_carpetas_v2",
        JSON.stringify(nuevasCarpetas),
      );
    } catch (error) {
      console.error(error);
    }
  };

  const crearCarpeta = () => {
    if (nombreNuevaCarpeta.trim() === "") return;
    const nuevaCarpeta = {
      id: Date.now().toString(),
      nombre: nombreNuevaCarpeta,
      rutinas: [],
      expandida: true,
    };
    const nuevasCarpetas = [...carpetas, nuevaCarpeta];
    setCarpetas(nuevasCarpetas);
    guardarCarpetas(nuevasCarpetas);
    setNombreNuevaCarpeta("");
    setModalCarpetaVisible(false);
  };

  const editarCarpeta = () => {
    if (nuevoNombreEdicionCarpeta.trim() === "" || !carpetaAEditarId) return;
    const nuevasCarpetas = carpetas.map((c) =>
      c.id === carpetaAEditarId
        ? { ...c, nombre: nuevoNombreEdicionCarpeta }
        : c,
    );
    setCarpetas(nuevasCarpetas);
    guardarCarpetas(nuevasCarpetas);
    setModalEditarCarpetaVisible(false);
    setCarpetaAEditarId(null);
  };

  const toggleExpandirCarpeta = (idCarpeta: string) => {
    const nuevasCarpetas = carpetas.map((c) =>
      c.id === idCarpeta ? { ...c, expandida: !c.expandida } : c,
    );
    setCarpetas(nuevasCarpetas);
    guardarCarpetas(nuevasCarpetas);
  };

  const abrirModalCrearRutina = (idCarpeta: string) => {
    setCarpetaDestinoId(idCarpeta);
    setModalRutinaVisible(true);
  };

  const crearRutina = () => {
    const nombreLimpio = nombreNuevaRutina.trim();
    if (nombreLimpio === "" || !carpetaDestinoId) return;
    const existeDuplicado = carpetas.some((c) =>
      c.rutinas.some(
        (r: string) => r.toLowerCase() === nombreLimpio.toLowerCase(),
      ),
    );
    if (existeDuplicado) {
      Alert.alert("Nombre Repetido", `Ya existe una rutina "${nombreLimpio}".`);
      return;
    }
    const nuevasCarpetas = carpetas.map((c) =>
      c.id === carpetaDestinoId
        ? { ...c, rutinas: [...c.rutinas, nombreLimpio] }
        : c,
    );
    setCarpetas(nuevasCarpetas);
    guardarCarpetas(nuevasCarpetas);
    setNombreNuevaRutina("");
    setModalRutinaVisible(false);
  };

  const editarRutina = async () => {
    if (nuevoNombreEdicionRutina.trim() === "" || !rutinaAEditar) return;
    const { idCarpeta, nombreRutina } = rutinaAEditar;
    const nuevoNombre = nuevoNombreEdicionRutina.trim();
    if (nuevoNombre.toLowerCase() !== nombreRutina.toLowerCase()) {
      const existeDuplicado = carpetas.some((c) =>
        c.rutinas.some(
          (r: string) => r.toLowerCase() === nuevoNombre.toLowerCase(),
        ),
      );
      if (existeDuplicado) {
        Alert.alert("Nombre Repetido", `Ya existe "${nuevoNombre}".`);
        return;
      }
    }
    const nuevasCarpetas = carpetas.map((c) => {
      if (c.id === idCarpeta) {
        return {
          ...c,
          rutinas: c.rutinas.map((r: string) =>
            r === nombreRutina ? nuevoNombre : r,
          ),
        };
      }
      return c;
    });
    setCarpetas(nuevasCarpetas);
    guardarCarpetas(nuevasCarpetas);
    try {
      const datosViejos = await AsyncStorage.getItem(`@rutina_${nombreRutina}`);
      if (datosViejos !== null) {
        await AsyncStorage.setItem(`@rutina_${nuevoNombre}`, datosViejos);
        await AsyncStorage.removeItem(`@rutina_${nombreRutina}`);
      }
    } catch (e) {
      console.error(e);
    }
    setModalEditarRutinaVisible(false);
    setRutinaAEditar(null);
  };

  const confirmarEliminarCarpeta = (idCarpeta: string) => {
    const carpeta = carpetas.find((c) => c.id === idCarpeta);
    setItemAEliminar({
      tipo: "carpeta",
      idCarpeta,
      nombreMostrar: carpeta?.nombre || "esta carpeta",
    });
    setModalEliminarVisible(true);
  };

  const confirmarEliminarRutina = (idCarpeta: string, nombreRutina: string) => {
    setItemAEliminar({
      tipo: "rutina",
      idCarpeta,
      nombreRutina,
      nombreMostrar: nombreRutina,
    });
    setModalEliminarVisible(true);
  };

  const ejecutarEliminacion = async () => {
    if (!itemAEliminar) return;
    if (itemAEliminar.tipo === "carpeta") {
      const nuevasCarpetas = carpetas.filter(
        (c) => c.id !== itemAEliminar.idCarpeta,
      );
      setCarpetas(nuevasCarpetas);
      guardarCarpetas(nuevasCarpetas);
      setOpcionesCarpetaId(null);
    } else if (itemAEliminar.tipo === "rutina" && itemAEliminar.nombreRutina) {
      const nuevasCarpetas = carpetas.map((c) => {
        if (c.id === itemAEliminar.idCarpeta) {
          return {
            ...c,
            rutinas: c.rutinas.filter(
              (r: string) => r !== itemAEliminar.nombreRutina,
            ),
          };
        }
        return c;
      });
      setCarpetas(nuevasCarpetas);
      guardarCarpetas(nuevasCarpetas);
      await AsyncStorage.removeItem(`@rutina_${itemAEliminar.nombreRutina}`);
      setOpcionesRutinaSeleccionada(null);
    }
    setModalEliminarVisible(false);
    setItemAEliminar(null);
  };

  const renderBotonEliminarCarpeta = (idCarpeta: string) => (
    <TouchableOpacity
      style={styles.botonEliminarSwipeCarpeta}
      onPress={() => confirmarEliminarCarpeta(idCarpeta)}
    >
      <MaterialCommunityIcons name="trash-can-outline" size={24} color="#FFF" />
    </TouchableOpacity>
  );

  const renderBotonEliminarRutina = (
    idCarpeta: string,
    nombreRutina: string,
  ) => (
    <TouchableOpacity
      style={styles.botonEliminarSwipeRutina}
      onPress={() => confirmarEliminarRutina(idCarpeta, nombreRutina)}
    >
      <MaterialCommunityIcons name="trash-can-outline" size={20} color="#FFF" />
    </TouchableOpacity>
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View
        style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}
      >
        {/* HEADER PRINCIPAL */}
        <View style={styles.header}>
          <Text style={styles.tituloPrincipal}>Rutinas</Text>
          <TouchableOpacity
            style={styles.btnNavCircular}
            onPress={() => setModalCarpetaVisible(true)}
          >
            <MaterialCommunityIcons
              name="folder-plus-outline"
              size={22}
              color={UI.textPrimary}
            />
          </TouchableOpacity>
        </View>

        <FlatList
          data={carpetas}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
          ListEmptyComponent={
            <Text style={styles.textoVacio}>
              No tenés carpetas. Creá una para empezar.
            </Text>
          }
          renderItem={({ item }) => (
            <View style={styles.bloqueCarpeta}>
              <Swipeable
                renderRightActions={() => renderBotonEliminarCarpeta(item.id)}
              >
                <View style={styles.cabeceraCarpetaContainer}>
                  <TouchableOpacity
                    style={styles.cabeceraCarpetaToque}
                    onPress={() => toggleExpandirCarpeta(item.id)}
                  >
                    <MaterialCommunityIcons
                      name={
                        item.expandida
                          ? "folder-open-outline"
                          : "folder-outline"
                      }
                      size={22}
                      color={UI.accentPrimary}
                    />
                    <Text style={styles.textoCarpeta}>{item.nombre}</Text>
                    <MaterialCommunityIcons
                      name={item.expandida ? "chevron-up" : "chevron-down"}
                      size={20}
                      color={UI.textMuted}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.botonOpcionesCarpeta}
                    onPress={() => setOpcionesCarpetaId(item.id)}
                  >
                    <MaterialCommunityIcons
                      name="dots-horizontal"
                      size={22}
                      color={UI.textSecondary}
                    />
                  </TouchableOpacity>
                </View>
              </Swipeable>

              {item.expandida && (
                <View style={styles.contenedorRutinas}>
                  {item.rutinas.map((rutina: string) => (
                    <Swipeable
                      key={rutina}
                      renderRightActions={() =>
                        renderBotonEliminarRutina(item.id, rutina)
                      }
                    >
                      <View style={styles.tarjetaRutinaHevy}>
                        <View style={styles.cabeceraTarjetaRutina}>
                          <TouchableOpacity
                            style={{ flex: 1 }}
                            onPress={() => router.push(`/${rutina}`)}
                          >
                            <Text style={styles.textoRutina} numberOfLines={1}>
                              {rutina}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.botonOpcionesRutina}
                            onPress={() =>
                              setOpcionesRutinaSeleccionada({
                                idCarpeta: item.id,
                                nombreRutina: rutina,
                              })
                            }
                          >
                            <MaterialCommunityIcons
                              name="dots-horizontal"
                              size={20}
                              color={UI.textSecondary}
                            />
                          </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                          activeOpacity={0.85}
                          style={styles.btnEmpezarRutinaCard}
                          onPress={() => router.push(`/${rutina}`)}
                        >
                          <Text style={styles.textoBtnEmpezarCard}>
                            Empezar Rutina
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </Swipeable>
                  ))}
                  <TouchableOpacity
                    style={styles.botonNuevaRutina}
                    onPress={() => abrirModalCrearRutina(item.id)}
                  >
                    <MaterialCommunityIcons
                      name="plus"
                      size={18}
                      color={UI.textSecondary}
                    />
                    <Text style={styles.textoNuevaRutina}>Crear rutina</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        />

        {/* MODAL BIENVENIDA */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={modalNombreVisible}
        >
          <View
            style={[
              styles.backdropModal,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            <View style={styles.cajaModalCentrada}>
              <Text style={styles.tituloModalCentered}>¡Bienvenido!</Text>
              <Text style={styles.subtituloModalCentered}>
                ¿Cómo querés que te llame en los entrenamientos?
              </Text>
              <TextInput
                style={styles.inputModalBase}
                placeholder="Ingresá tu apodo..."
                placeholderTextColor={UI.textMuted}
                value={inputNombre}
                onChangeText={setInputNombre}
                autoFocus={true}
              />
              <TouchableOpacity
                style={styles.btnPrimarioFull}
                onPress={guardarNombre}
              >
                <Text style={styles.textoBtnPrimarioFull}>Comenzar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* MODAL CREAR CARPETA */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={modalCarpetaVisible}
          onRequestClose={() => setModalCarpetaVisible(false)}
        >
          <View
            style={[
              styles.backdropModal,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            <View style={styles.cajaModalCentrada}>
              <Text style={styles.tituloModalCentered}>Nueva carpeta</Text>
              <TextInput
                style={styles.inputModalBase}
                placeholder="Ej. Hipertrofia..."
                placeholderTextColor={UI.textMuted}
                value={nombreNuevaCarpeta}
                onChangeText={setNombreNuevaCarpeta}
                autoFocus={true}
              />
              <View style={styles.filaBotonesAccion}>
                <TouchableOpacity
                  style={styles.btnSecundarioMitad}
                  onPress={() => setModalCarpetaVisible(false)}
                >
                  <Text style={styles.textoBtnSecundarioMitad}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnPrimarioMitad}
                  onPress={crearCarpeta}
                >
                  <Text style={styles.textoBtnPrimarioMitad}>Crear</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* MODAL CREAR RUTINA */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={modalRutinaVisible}
          onRequestClose={() => setModalRutinaVisible(false)}
        >
          <View
            style={[
              styles.backdropModal,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            <View style={styles.cajaModalCentrada}>
              <Text style={styles.tituloModalCentered}>Nueva rutina</Text>
              <TextInput
                style={styles.inputModalBase}
                placeholder="Ej. Empuje, Piernas..."
                placeholderTextColor={UI.textMuted}
                value={nombreNuevaRutina}
                onChangeText={setNombreNuevaRutina}
                autoFocus={true}
              />
              <View style={styles.filaBotonesAccion}>
                <TouchableOpacity
                  style={styles.btnSecundarioMitad}
                  onPress={() => setModalRutinaVisible(false)}
                >
                  <Text style={styles.textoBtnSecundarioMitad}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnPrimarioMitad}
                  onPress={crearRutina}
                >
                  <Text style={styles.textoBtnPrimarioMitad}>Crear</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* BOTTOM SHEET OPCIONES CARPETA */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={!!opcionesCarpetaId}
          onRequestClose={() => setOpcionesCarpetaId(null)}
        >
          <View style={styles.backdropModalSheet}>
            <View
              style={[
                styles.sheetModal,
                { paddingBottom: Math.max(insets.bottom, 16) + 16 },
              ]}
            >
              <View style={styles.handleSheet} />
              <Text style={styles.tituloSheet}>Opciones de carpeta</Text>
              <TouchableOpacity
                style={styles.opcionFilaSheet}
                onPress={() => {
                  const carpeta = carpetas.find(
                    (c) => c.id === opcionesCarpetaId,
                  );
                  setNuevoNombreEdicionCarpeta(carpeta?.nombre || "");
                  setCarpetaAEditarId(opcionesCarpetaId);
                  setOpcionesCarpetaId(null);
                  setModalEditarCarpetaVisible(true);
                }}
              >
                <MaterialCommunityIcons
                  name="pencil-outline"
                  size={20}
                  color={UI.textPrimary}
                />
                <Text style={styles.textoOpcionSheet}>Renombrar carpeta</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.opcionFilaSheet, { borderBottomWidth: 0 }]}
                onPress={() => confirmarEliminarCarpeta(opcionesCarpetaId!)}
              >
                <MaterialCommunityIcons
                  name="trash-can-outline"
                  size={20}
                  color={UI.accentDanger}
                />
                <Text
                  style={[styles.textoOpcionSheet, { color: UI.accentDanger }]}
                >
                  Eliminar carpeta
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnCancelarSheet}
                onPress={() => setOpcionesCarpetaId(null)}
              >
                <Text style={styles.textoBtnCancelarSheet}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* MODAL EDITAR CARPETA */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={modalEditarCarpetaVisible}
          onRequestClose={() => setModalEditarCarpetaVisible(false)}
        >
          <View
            style={[
              styles.backdropModal,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            <View style={styles.cajaModalCentrada}>
              <Text style={styles.tituloModalCentered}>Renombrar carpeta</Text>
              <TextInput
                style={styles.inputModalBase}
                value={nuevoNombreEdicionCarpeta}
                onChangeText={setNuevoNombreEdicionCarpeta}
                autoFocus={true}
              />
              <View style={styles.filaBotonesAccion}>
                <TouchableOpacity
                  style={styles.btnSecundarioMitad}
                  onPress={() => {
                    setModalEditarCarpetaVisible(false);
                    setCarpetaAEditarId(null);
                  }}
                >
                  <Text style={styles.textoBtnSecundarioMitad}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnPrimarioMitad}
                  onPress={editarCarpeta}
                >
                  <Text style={styles.textoBtnPrimarioMitad}>Guardar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* BOTTOM SHEET OPCIONES RUTINA */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={!!opcionesRutinaSeleccionada}
          onRequestClose={() => setOpcionesRutinaSeleccionada(null)}
        >
          <View style={styles.backdropModalSheet}>
            <View
              style={[
                styles.sheetModal,
                { paddingBottom: Math.max(insets.bottom, 16) + 16 },
              ]}
            >
              <View style={styles.handleSheet} />
              <Text style={styles.tituloSheet}>Opciones de rutina</Text>
              <TouchableOpacity
                style={styles.opcionFilaSheet}
                onPress={() => {
                  setNuevoNombreEdicionRutina(
                    opcionesRutinaSeleccionada!.nombreRutina,
                  );
                  setRutinaAEditar(opcionesRutinaSeleccionada);
                  setOpcionesRutinaSeleccionada(null);
                  setModalEditarRutinaVisible(true);
                }}
              >
                <MaterialCommunityIcons
                  name="pencil-outline"
                  size={20}
                  color={UI.textPrimary}
                />
                <Text style={styles.textoOpcionSheet}>Renombrar rutina</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.opcionFilaSheet, { borderBottomWidth: 0 }]}
                onPress={() =>
                  confirmarEliminarRutina(
                    opcionesRutinaSeleccionada!.idCarpeta,
                    opcionesRutinaSeleccionada!.nombreRutina,
                  )
                }
              >
                <MaterialCommunityIcons
                  name="trash-can-outline"
                  size={20}
                  color={UI.accentDanger}
                />
                <Text
                  style={[styles.textoOpcionSheet, { color: UI.accentDanger }]}
                >
                  Eliminar rutina
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnCancelarSheet}
                onPress={() => setOpcionesRutinaSeleccionada(null)}
              >
                <Text style={styles.textoBtnCancelarSheet}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* MODAL EDITAR RUTINA */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={modalEditarRutinaVisible}
          onRequestClose={() => {
            setModalEditarRutinaVisible(false);
            setRutinaAEditar(null);
          }}
        >
          <View
            style={[
              styles.backdropModal,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            <View style={styles.cajaModalCentrada}>
              <Text style={styles.tituloModalCentered}>Renombrar rutina</Text>
              <TextInput
                style={styles.inputModalBase}
                value={nuevoNombreEdicionRutina}
                onChangeText={setNuevoNombreEdicionRutina}
                autoFocus={true}
              />
              <View style={styles.filaBotonesAccion}>
                <TouchableOpacity
                  style={styles.btnSecundarioMitad}
                  onPress={() => {
                    setModalEditarRutinaVisible(false);
                    setRutinaAEditar(null);
                  }}
                >
                  <Text style={styles.textoBtnSecundarioMitad}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnPrimarioMitad}
                  onPress={editarRutina}
                >
                  <Text style={styles.textoBtnPrimarioMitad}>Guardar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* MODAL CONFIRMAR ELIMINACIÓN */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={modalEliminarVisible}
          onRequestClose={() => {
            setModalEliminarVisible(false);
            setItemAEliminar(null);
          }}
        >
          <View
            style={[
              styles.backdropModal,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            <View style={styles.cajaModalCentrada}>
              <MaterialCommunityIcons
                name="alert-circle-outline"
                size={40}
                color={UI.accentDanger}
                style={{ alignSelf: "center", marginBottom: 12 }}
              />
              <Text style={styles.tituloModalCentered}>
                Eliminar {itemAEliminar?.tipo}
              </Text>
              <Text style={styles.subtituloModalCentered}>
                ¿Seguro que querés borrar "{itemAEliminar?.nombreMostrar}"?
                {itemAEliminar?.tipo === "carpeta" &&
                  "\nSe borrarán todas las rutinas adentro."}
              </Text>
              <View style={styles.filaBotonesAccion}>
                <TouchableOpacity
                  style={styles.btnSecundarioMitad}
                  onPress={() => {
                    setModalEliminarVisible(false);
                    setItemAEliminar(null);
                  }}
                >
                  <Text style={styles.textoBtnSecundarioMitad}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.btnPrimarioMitad,
                    { backgroundColor: UI.accentDanger },
                  ]}
                  onPress={ejecutarEliminacion}
                >
                  <Text style={styles.textoBtnPrimarioMitad}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </GestureHandlerRootView>
  );
}

const createStyles = (UI: UIPalette) =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.bgApp, paddingHorizontal: 16 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 16,
    marginBottom: 16,
  },
  tituloPrincipal: {
    fontSize: 24,
    fontWeight: "800",
    color: UI.textPrimary,
    letterSpacing: -0.5,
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
  textoVacio: {
    color: UI.textMuted,
    textAlign: "center",
    marginTop: 50,
    fontSize: 14,
    fontWeight: "500",
  },
  bloqueCarpeta: {
    marginBottom: 22,
  },
  cabeceraCarpetaContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  cabeceraCarpetaToque: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    gap: 8,
  },
  textoCarpeta: {
    flex: 1,
    color: UI.textSecondary,
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  botonOpcionesCarpeta: {
    padding: 6,
  },
  contenedorRutinas: {
    gap: 12,
  },
  tarjetaRutinaHevy: {
    backgroundColor: UI.bgCard,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  cabeceraTarjetaRutina: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  textoRutina: {
    color: UI.textPrimary,
    fontSize: 17,
    fontWeight: "700",
  },
  botonOpcionesRutina: {
    padding: 4,
  },
  btnEmpezarRutinaCard: {
    backgroundColor: UI.accentPrimary,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: "center",
  },
  textoBtnEmpezarCard: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  botonNuevaRutina: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    gap: 8,
    marginTop: 4,
  },
  textoNuevaRutina: {
    color: UI.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  botonEliminarSwipeCarpeta: {
    backgroundColor: UI.accentDanger,
    justifyContent: "center",
    alignItems: "center",
    width: 70,
    borderRadius: 14,
    marginLeft: 10,
  },
  botonEliminarSwipeRutina: {
    backgroundColor: UI.accentDanger,
    justifyContent: "center",
    alignItems: "center",
    width: 60,
    marginLeft: 10,
    borderRadius: 10,
    marginVertical: 4,
  },
  backdropModal: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: UI.modalBackdrop,
  },
  cajaModalCentrada: {
    backgroundColor: UI.bgCard,
    width: "85%",
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  tituloModalCentered: {
    color: UI.textPrimary,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
    textAlign: "center",
  },
  subtituloModalCentered: {
    color: UI.textSecondary,
    fontSize: 14,
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 20,
  },
  inputModalBase: {
    backgroundColor: UI.bgInput,
    color: UI.textPrimary,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    fontSize: 15,
    marginBottom: 24,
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
    color: "#FFF",
    fontSize: 14,
    fontWeight: "600",
  },
  btnPrimarioFull: {
    backgroundColor: UI.accentPrimary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  textoBtnPrimarioFull: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "700",
  },
  backdropModalSheet: {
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
});
