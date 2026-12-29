import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { Stack, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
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
import { EJERCICIOS_DB, EQUIPAMIENTO, GRUPOS_MUSCULARES } from "../ejercicios";

import { UIPalette } from "../constants/ui";
import { useTheme } from "../context/ThemeContext";

export default function PantallaCatalogo() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { ui: UI } = useTheme();
  const styles = useMemo(() => createStyles(UI), [UI]);
  const [ejerciciosPersonalizados, setEjerciciosPersonalizados] = useState<
    any[]
  >([]);

  const [busquedaCatalog, setBusquedaCatalog] = useState("");
  const [filtroEquipamientoCat, setFiltroEquipamientoCat] =
    useState("Todo Equipamiento");
  const [filtroMusculoCat, setFiltroMusculoCat] = useState("Todos Músculos");
  const [verMisEjercicios, setVerMisEjercicios] = useState(false);

  const [modalCrearEjercicioVisible, setModalCrearEjercicioVisible] =
    useState(false);
  const [ejercicioEditandoId, setEjercicioEditandoId] = useState<string | null>(
    null,
  );

  const [nuevoNombreEjercicio, setNuevoNombreEjercicio] = useState("");
  const [nuevoEquipamiento, setNuevoEquipamiento] = useState("Ninguno");
  const [nuevoMusculoEjercicio, setNuevoMusculoEjercicio] = useState("Pecho");
  const [nuevoMediaUrl, setNuevoMediaUrl] = useState("");
  const [nuevaDescripcion, setNuevaDescripcion] = useState("");
  const [nuevosMusculosSecundarios, setNuevosMusculosSecundarios] = useState<
    string[]
  >([]);
  const [tempSecundarios, setTempSecundarios] = useState<string[]>([]);

  const [tipoSelectorAbierto, setTipoSelectorAbierto] = useState<
    | "equipamiento"
    | "primario"
    | "secundario"
    | "filtroEquipoCat"
    | "filtroMusculoCat"
    | null
  >(null);
  const [busquedaSubModal, setBusquedaSubModal] = useState("");

  useEffect(() => {
    cargarEjerciciosPersonalizados();
  }, []);

  const cargarEjerciciosPersonalizados = async () => {
    try {
      const datos = await AsyncStorage.getItem("@ejercicios_custom");
      if (datos !== null) setEjerciciosPersonalizados(JSON.parse(datos));
    } catch (error) {
      console.error(error);
    }
  };

  const toggleMusculoSecundario = (musculo: string) => {
    setTempSecundarios((prev) =>
      prev.includes(musculo)
        ? prev.filter((m) => m !== musculo)
        : [...prev, musculo],
    );
  };

  const seleccionarMedia = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permiso denegado", "Se requiere acceso a la galería.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 1,
    });
    if (!result.canceled) setNuevoMediaUrl(result.assets[0].uri);
  };

  const guardarEjercicioPersonalizado = async () => {
    if (nuevoNombreEjercicio.trim() === "") {
      Alert.alert("Error", "El nombre es obligatorio.");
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

    const nuevaLista = ejercicioEditandoId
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
    } catch (error) {
      console.error(error);
    }
    setModalCrearEjercicioVisible(false);
    setEjercicioEditandoId(null);
    setNuevosMusculosSecundarios([]);
  };

  const eliminarEjercicioDeDB = (idCustom: string) => {
    Alert.alert(
      "Eliminar Ejercicio",
      "¿Borrar definitivamente este ejercicio?",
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
            try {
              await AsyncStorage.setItem(
                "@ejercicios_custom",
                JSON.stringify(nuevaLista),
              );
            } catch (error) {
              console.error(error);
            }
          },
        },
      ],
    );
  };

  const abrirEditor = (item: any) => {
    setEjercicioEditandoId(item.id);
    setNuevoNombreEjercicio(item.nombre);
    setNuevoMusculoEjercicio(item.musculo);
    setNuevoEquipamiento(item.equipamiento || "Ninguno");
    setNuevoMediaUrl(item.imagenUrl || "");
    setNuevaDescripcion(item.descripcion || "");
    setNuevosMusculosSecundarios(
      item.musculosTrabajados ? item.musculosTrabajados.slice(1) : [],
    );
    setModalCrearEjercicioVisible(true);
  };

  const TODOS_LOS_EJERCICIOS = [
    ...EJERCICIOS_DB,
    ...ejerciciosPersonalizados,
  ].sort((a, b) => a.nombre.localeCompare(b.nombre));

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

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>
      <Stack.Screen options={{ headerShown: false }} />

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
        <Text style={styles.tituloPrincipal}>Biblioteca</Text>
        <TouchableOpacity
          style={styles.btnNavCircular}
          onPress={() => {
            setEjercicioEditandoId(null);
            setNuevoNombreEjercicio("");
            setNuevoEquipamiento("Ninguno");
            setNuevoMusculoEjercicio("Pecho");
            setNuevoMediaUrl("");
            setNuevaDescripcion("");
            setNuevosMusculosSecundarios([]);
            setModalCrearEjercicioVisible(true);
          }}
        >
          <MaterialCommunityIcons
            name="plus"
            size={22}
            color={UI.textPrimary}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.cajaInputBusqueda}>
        <MaterialCommunityIcons name="magnify" size={20} color={UI.textMuted} />
        <TextInput
          placeholder="Buscar ejercicio..."
          placeholderTextColor={UI.textMuted}
          style={styles.inputBusqueda}
          value={busquedaCatalog}
          onChangeText={setBusquedaCatalog}
        />
      </View>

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
              Mis Ejercicios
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
              filtroMusculoCat !== "Todos Músculos" && styles.chipFiltroActivo,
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
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: 36 + Math.max(insets.bottom, 16),
        }}
        ListEmptyComponent={
          <Text style={styles.textoVacio}>No se encontraron ejercicios.</Text>
        }
        renderItem={({ item }) => {
          const miniatura = item.imagenUrl || item.gifUrl;
          const esCustom = item.id.includes("custom");

          return (
            <View style={styles.itemFilaCatalogo}>
              <View style={styles.miniaturaCatalogoContenedor}>
                {miniatura ? (
                  <Image
                    source={{ uri: miniatura }}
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
                <Text style={styles.nombreItemCatalogo} numberOfLines={1}>
                  {item.nombre}
                </Text>
                <Text style={styles.subItemCatalogo}>
                  {item.musculo} {esCustom && " • Personalizado"}
                </Text>
              </View>

              {esCustom && (
                <View style={styles.filaAccionesDB}>
                  <TouchableOpacity
                    style={styles.btnIconoMini}
                    onPress={() => abrirEditor(item)}
                  >
                    <MaterialCommunityIcons
                      name="pencil-outline"
                      size={18}
                      color={UI.textSecondary}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.btnIconoMini}
                    onPress={() => eliminarEjercicioDeDB(item.id)}
                  >
                    <MaterialCommunityIcons
                      name="trash-can-outline"
                      size={18}
                      color={UI.accentDanger}
                    />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        }}
      />

      {/* MODAL CREACIÓN */}
      <Modal
        animationType="slide"
        transparent={false}
        visible={modalCrearEjercicioVisible}
        onRequestClose={() => setModalCrearEjercicioVisible(false)}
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
              onPress={() => setModalCrearEjercicioVisible(false)}
            >
              <Text style={styles.linkCancelar}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={styles.tituloNavCatalogo}>
              {ejercicioEditandoId ? "Editar ejercicio" : "Crear ejercicio"}
            </Text>
            <TouchableOpacity onPress={guardarEjercicioPersonalizado}>
              <Text style={styles.linkAccionAzul}>Guardar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              padding: 16,
              paddingBottom: 32 + Math.max(insets.bottom, 16),
            }}
          >
            <TouchableOpacity
              style={styles.btnAgregarFoto}
              onPress={seleccionarMedia}
            >
              <View style={styles.avatarFoto}>
                {nuevoMediaUrl ? (
                  <Image
                    source={{ uri: nuevoMediaUrl }}
                    style={{ width: "100%", height: "100%" }}
                  />
                ) : (
                  <MaterialCommunityIcons
                    name="camera-plus"
                    size={28}
                    color={UI.textMuted}
                  />
                )}
              </View>
              <Text style={styles.textoAgregarFoto}>Añadir imagen o GIF</Text>
            </TouchableOpacity>

            <View style={styles.seccionFormulario}>
              <TextInput
                style={styles.inputFormularioGrande}
                placeholder="Nombre del ejercicio"
                placeholderTextColor={UI.textMuted}
                value={nuevoNombreEjercicio}
                onChangeText={setNuevoNombreEjercicio}
              />
            </View>

            <View style={styles.cajaOpcionesFormulario}>
              <TouchableOpacity
                style={styles.filaFormulario}
                onPress={() => setTipoSelectorAbierto("equipamiento")}
              >
                <Text style={styles.labelFormulario}>Equipamiento</Text>
                <View style={styles.valorFormularioArrow}>
                  <Text
                    style={[
                      styles.textoValorFormulario,
                      nuevoEquipamiento !== "Ninguno" && {
                        color: UI.textPrimary,
                      },
                    ]}
                  >
                    {nuevoEquipamiento === "Ninguno"
                      ? "Seleccionar"
                      : nuevoEquipamiento}
                  </Text>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={20}
                    color={UI.textMuted}
                  />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.filaFormulario}
                onPress={() => setTipoSelectorAbierto("primario")}
              >
                <Text style={styles.labelFormulario}>Músculo principal</Text>
                <View style={styles.valorFormularioArrow}>
                  <Text
                    style={[
                      styles.textoValorFormulario,
                      { color: UI.textPrimary },
                    ]}
                  >
                    {nuevoMusculoEjercicio}
                  </Text>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={20}
                    color={UI.textMuted}
                  />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.filaFormulario, { borderBottomWidth: 0 }]}
                onPress={() => {
                  setTempSecundarios(nuevosMusculosSecundarios);
                  setBusquedaSubModal("");
                  setTipoSelectorAbierto("secundario");
                }}
              >
                <Text style={styles.labelFormulario}>Músculos secundarios</Text>
                <View style={styles.valorFormularioArrow}>
                  <Text
                    style={[
                      styles.textoValorFormulario,
                      nuevosMusculosSecundarios.length > 0 && {
                        color: UI.textPrimary,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {nuevosMusculosSecundarios.length === 0
                      ? "Opcional"
                      : nuevosMusculosSecundarios.join(", ")}
                  </Text>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={20}
                    color={UI.textMuted}
                  />
                </View>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* SUB-MODAL DESLIZABLE */}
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

            <Text style={styles.tituloNavCatalogo}>
              {tipoSelectorAbierto === "secundario"
                ? "Músculos secundarios"
                : "Seleccionar"}
            </Text>

            {tipoSelectorAbierto === "secundario" ? (
              <TouchableOpacity
                onPress={() => {
                  setNuevosMusculosSecundarios(tempSecundarios);
                  setTipoSelectorAbierto(null);
                }}
              >
                <Text style={styles.linkAccionAzul}>Guardar</Text>
              </TouchableOpacity>
            ) : (
              <View style={{ width: 55 }} />
            )}
          </View>

          <View style={styles.cajaInputBusqueda}>
            <MaterialCommunityIcons
              name="magnify"
              size={20}
              color={UI.textMuted}
            />
            <TextInput
              placeholder="Buscar..."
              placeholderTextColor={UI.textMuted}
              style={styles.inputBusqueda}
              value={busquedaSubModal}
              onChangeText={setBusquedaSubModal}
            />
          </View>

          <FlatList
            data={(tipoSelectorAbierto === "equipamiento" ||
            tipoSelectorAbierto === "filtroEquipoCat"
              ? EQUIPAMIENTO
              : GRUPOS_MUSCULARES
            ).filter((item) =>
              item.toLowerCase().includes(busquedaSubModal.toLowerCase()),
            )}
            keyExtractor={(item) => item}
            contentContainerStyle={{
              paddingBottom: 36 + Math.max(insets.bottom, 16),
            }}
            renderItem={({ item }) => {
              let estaSeleccionado = false;
              if (tipoSelectorAbierto === "equipamiento")
                estaSeleccionado = item === nuevoEquipamiento;
              if (tipoSelectorAbierto === "primario")
                estaSeleccionado = item === nuevoMusculoEjercicio;
              if (tipoSelectorAbierto === "secundario")
                estaSeleccionado = tempSecundarios.includes(item);
              if (tipoSelectorAbierto === "filtroEquipoCat")
                estaSeleccionado = item === filtroEquipamientoCat;
              if (tipoSelectorAbierto === "filtroMusculoCat")
                estaSeleccionado = item === filtroMusculoCat;

              return (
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
                  {estaSeleccionado && (
                    <MaterialCommunityIcons
                      name="check"
                      size={22}
                      color={UI.accentPrimary}
                    />
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (UI: UIPalette) =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: UI.bgApp },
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
  tituloPrincipal: {
    fontSize: 16,
    fontWeight: "700",
    color: UI.textPrimary,
  },
  cajaInputBusqueda: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: UI.bgCard,
    marginHorizontal: 16,
    marginBottom: 12,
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
    marginBottom: 16,
  },
  chipFiltro: {
    backgroundColor: UI.bgCard,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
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
  textoVacio: {
    color: UI.textMuted,
    textAlign: "center",
    marginTop: 30,
    fontSize: 13,
  },
  itemFilaCatalogo: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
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
    fontSize: 15,
    fontWeight: "600",
    color: UI.textPrimary,
  },
  subItemCatalogo: {
    fontSize: 12,
    color: UI.textSecondary,
    marginTop: 2,
  },
  filaAccionesDB: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  btnIconoMini: {
    padding: 8,
    backgroundColor: UI.bgCard,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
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
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: UI.borderSubtle,
  },
  tituloNavCatalogo: {
    fontSize: 16,
    fontWeight: "700",
    color: UI.textPrimary,
  },
  linkAccionAzul: {
    color: UI.accentPrimary,
    fontSize: 15,
    fontWeight: "700",
  },
  linkCancelar: {
    color: UI.textSecondary,
    fontSize: 15,
    fontWeight: "600",
  },
  btnAgregarFoto: {
    alignItems: "center",
    marginVertical: 24,
  },
  avatarFoto: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: UI.bgCard,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: UI.borderSubtle,
  },
  textoAgregarFoto: {
    color: UI.accentPrimary,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 12,
  },
  seccionFormulario: {
    marginBottom: 24,
  },
  inputFormularioGrande: {
    fontSize: 22,
    fontWeight: "700",
    color: UI.textPrimary,
    borderBottomWidth: 1,
    borderBottomColor: UI.borderSubtle,
    paddingBottom: 10,
  },
  cajaOpcionesFormulario: {
    backgroundColor: UI.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: UI.borderSubtle,
    paddingHorizontal: 16,
  },
  filaFormulario: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: UI.borderSubtle,
  },
  labelFormulario: {
    color: UI.textPrimary,
    fontSize: 15,
    fontWeight: "500",
  },
  valorFormularioArrow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: "50%",
  },
  textoValorFormulario: {
    fontSize: 14,
    color: UI.textMuted,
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
    fontWeight: "500",
    color: UI.textPrimary,
  },
});
