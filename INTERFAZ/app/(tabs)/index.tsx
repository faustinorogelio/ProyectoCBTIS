import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Picker } from "@react-native-picker/picker";
import { BlurView } from "expo-blur";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";

const { width } = Dimensions.get("window");

export default function AppCBTis() {
  const isDarkMode = useColorScheme() === "dark";
  const [isRegistered, setIsRegistered] = useState(false);
  const [activeTab, setActiveTab] = useState("home");

  const [nombre, setNombre] = useState("");
  const [apellidoP, setApellidoP] = useState("");
  const [apellidoM, setApellidoM] = useState("");
  const [grupo, setGrupo] = useState("");
  const [especialidad, setEspecialidad] = useState("");
  const [turno, setTurno] = useState(""); // <-- Nuevo estado para el turno

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const cargarSesion = async () => {
      const sesion = await AsyncStorage.getItem("@cbtis_user");
      if (sesion) {
        const d = JSON.parse(sesion);
        setNombre(d.n);
        setApellidoP(d.ap);
        setApellidoM(d.am);
        setGrupo(d.g);
        setEspecialidad(d.e);
        setTurno(d.t || ""); // <-- Recuperar turno
        setIsRegistered(true);
      }
    };
    cargarSesion();

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(floatAnim, {
            toValue: 1,
            duration: 6000,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(floatAnim, {
            toValue: 0,
            duration: 6000,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ),
    ]).start();
  }, [fadeAnim, floatAnim]);

  const guardarRegistro = async () => {
    // Agregué 'turno' a la validación
    if (nombre && apellidoP && grupo && especialidad && turno) {
      const data = {
        n: nombre,
        ap: apellidoP,
        am: apellidoM,
        g: grupo,
        e: especialidad,
        t: turno, // <-- Guardar turno
      };
      await AsyncStorage.setItem("@cbtis_user", JSON.stringify(data));
      setIsRegistered(true);
    }
  };

  const moveX = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-40, 40],
  });
  const moveY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 60],
  });

  const theme = {
    guinda: "#9e2323",
    fondo: isDarkMode ? "#000" : "#F2F2F7",
    glass: isDarkMode
      ? "rgba(255, 255, 255, 0.08)"
      : "rgba(255, 255, 255, 0.5)",
    texto: isDarkMode ? "#FFF" : "#1C1C1E",
    input: isDarkMode ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.04)",
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.fondo }}>
      <StatusBar style="light" />

      {/* FONDO LIQUID GLASS iphone  */}
      <View style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            styles.glow,
            {
              backgroundColor: theme.guinda,
              top: "15%",
              left: -60,
              transform: [{ translateX: moveX }, { translateY: moveY }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.glow,
            {
              backgroundColor: "#f03f35",
              bottom: "20%",
              right: -80,
              width: 350,
              height: 350,
              transform: [{ translateX: moveY }, { translateY: moveX }],
            },
          ]}
        />
      </View>

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.header}>
            <Text style={[styles.mainTitle, { color: theme.texto }]}>
              -CBTis 149-
            </Text>
          </View>

          <Animated.View style={{ opacity: fadeAnim }}>
            <View style={[styles.glassCard, { backgroundColor: theme.glass }]}>
              {!isRegistered ? (
                <>
                  <Text style={styles.formLabel}>REGISTRO DIGITAL</Text>
                  <TextInput
                    style={[
                      styles.input,
                      { backgroundColor: theme.input, color: theme.texto },
                    ]}
                    placeholder="Nombre(s)"
                    placeholderTextColor="#d1d1d1"
                    onChangeText={setNombre}
                    value={nombre}
                  />
                  <View style={styles.row}>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          flex: 1,
                          marginRight: 8,
                          backgroundColor: theme.input,
                          color: theme.texto,
                        },
                      ]}
                      placeholder="Ap. Paterno"
                      placeholderTextColor="#d1d1d1"
                      onChangeText={setApellidoP}
                      value={apellidoP}
                    />
                    <TextInput
                      style={[
                        styles.input,
                        {
                          flex: 1,
                          backgroundColor: theme.input,
                          color: theme.texto,
                        },
                      ]}
                      placeholder="Ap. Materno"
                      placeholderTextColor="#d1d1d1"
                      onChangeText={setApellidoM}
                      value={apellidoM}
                    />
                  </View>
                  <TextInput
                    style={[
                      styles.input,
                      { backgroundColor: theme.input, color: theme.texto },
                    ]}
                    placeholder="Grado y Grupo (Ej: 3-A)"
                    placeholderTextColor="#d1d1d1"
                    onChangeText={setGrupo}
                    value={grupo}
                  />
                  <View
                    style={[styles.pickerBox, { backgroundColor: theme.input }]}
                  >
                    <Picker
                      selectedValue={especialidad}
                      onValueChange={setEspecialidad}
                      style={{ color: theme.texto }}
                    >
                      <Picker.Item label="Carrera..." value="" />
                      <Picker.Item
                        label="Ciencias de datos"
                        value="Ciencias de datos"
                      />
                      <Picker.Item label="Contabilidad" value="Contabilidad" />
                      <Picker.Item
                        label="Inteligencia Artificial"
                        value="Inteligencia Artificial"
                      />
                      <Picker.Item
                        label="Mant. Automotriz"
                        value="Mantenimiento Automotriz"
                      />
                      <Picker.Item label="Puericultura" value="Puericultura" />
                      <Picker.Item label="Lab.Clinico" value="Lab.Clinico" />
                      <Picker.Item label="Construcción" value="Construcción" />
                    </Picker>
                  </View>

                  {/* NUEVO APARTADO DE TURNO */}
                  <View
                    style={[styles.pickerBox, { backgroundColor: theme.input }]}
                  >
                    <Picker
                      selectedValue={turno}
                      onValueChange={setTurno}
                      style={{ color: theme.texto }}
                    >
                      <Picker.Item label="Selecciona Turno..." value="" />
                      <Picker.Item label="Matutino" value="Matutino" />
                      <Picker.Item label="Vespertino" value="Vespertino" />
                    </Picker>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.btnAction,
                      { backgroundColor: theme.guinda },
                    ]}
                    onPress={guardarRegistro}
                  >
                    <Text style={styles.btnText}>GENERAR ACCESO</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <View style={{ alignItems: "center" }}>
                  <QRCode
                    value={JSON.stringify({ n: nombre, g: grupo, t: turno })}
                    size={200}
                    color={theme.guinda}
                    backgroundColor="transparent"
                  />
                  <Text style={[styles.userName, { color: theme.texto }]}>
                    {nombre} {apellidoP}
                  </Text>
                  <Text style={{ color: "#888", marginTop: 5 }}>
                    {especialidad} | {turno}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      AsyncStorage.clear();
                      setIsRegistered(false);
                    }}
                    style={{ marginTop: 20 }}
                  >
                    <Text style={{ color: theme.guinda }}>Editar Perfil</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </Animated.View>
          <View style={{ height: 150 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* BARRA DE NAVEGACIÓN */}
      <View style={styles.navContainer}>
        <BlurView
          intensity={60}
          tint={isDarkMode ? "dark" : "light"}
          style={styles.navInner}
        >
          <TouchableOpacity
            onPress={() => setActiveTab("home")}
            style={styles.navItem}
          >
            <Ionicons
              name="phone-portrait"
              size={29}
              color={activeTab === "home" ? theme.guinda : "#888"}
            />
            <Text
              style={[
                styles.navText,
                { color: activeTab === "HOME" ? theme.guinda : "#888" },
              ]}
            >
              Inicio
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab("radio")}
            style={styles.radioContainer}
          >
            <View
              style={[
                styles.radioCircle,
                {
                  backgroundColor:
                    activeTab === "radio" ? theme.guinda : "#222",
                },
              ]}
            >
              <Ionicons name="newspaper" size={24} color="white" />
            </View>
            <Text
              style={[
                styles.navText,
                { color: activeTab === "radio" ? theme.guinda : "#888" },
              ]}
            >
              NEWS
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab("lib")}
            style={styles.navItem}
          >
            <Ionicons
              name="camera"
              size={29}
              color={activeTab === "lib" ? theme.guinda : "#888"}
            />
            <Text
              style={[
                styles.navText,
                { color: activeTab === "lib" ? theme.guinda : "#888" },
              ]}
            >
              ESCANEAR QR
            </Text>
          </TouchableOpacity>
        </BlurView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 25, paddingTop: 70 },
  glow: {
    position: "absolute",
    width: 300,
    height: 300,
    borderRadius: 150,
    opacity: 0.2,
    filter: "blur(50px)",
  },
  header: { alignItems: "center", marginBottom: 35 },
  mainTitle: { fontSize: 56, fontWeight: "900" },
  glassCard: {
    borderRadius: 40,
    padding: 25,
    borderWidth: 1,
    borderColor: "rgba(136, 132, 132, 0.45)",
  },
  formLabel: {
    color: "#ec3e3e",
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 20,
  },
  input: { padding: 16, borderRadius: 20, marginBottom: 12, fontSize: 16 },
  row: { flexDirection: "row" },
  pickerBox: { borderRadius: 20, overflow: "hidden", marginBottom: 12 },
  btnAction: {
    padding: 20,
    borderRadius: 20,
    alignItems: "center",
    marginTop: 8,
  },
  btnText: { color: "white", fontWeight: "bold" },
  userName: { fontSize: 22, fontWeight: "bold", marginTop: 15 },

  navContainer: {
    position: "absolute",
    bottom: 35,
    alignSelf: "center",
    width: width * 0.9,
    borderRadius: 40,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  navInner: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingVertical: 12,
  },
  navItem: { alignItems: "center" },
  navText: { fontSize: 10, fontWeight: "bold", marginTop: 4 },
  radioContainer: { alignItems: "center", top: -10 },
  radioCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },
});
// Este código es una aplicación React Native que implementa un sistema de registro digital para estudiantes del CBTis 149. Permite a los usuarios ingresar su información personal, generar un código QR con sus datos y navegar entre diferentes secciones de la aplicación. El diseño incluye efectos de fondo con animaciones y un estilo de vidrio esmerilado para las tarjetas de contenido.
