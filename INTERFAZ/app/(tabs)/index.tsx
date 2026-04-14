import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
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
  Appearance,
  View,
  Alert
} from "react-native";
import QRCode from "react-native-qrcode-svg";

const { width } = Dimensions.get("window");

export default function AppCBTis() {
  const isDarkMode = Appearance.getColorScheme() === "dark";
  const [isRegistered, setIsRegistered] = useState(false);
  const [numControl, setNumControl] = useState(""); 
  
  // Estados para la información del alumno
  const [nombre, setNombre] = useState("");
  const [especialidad, setEspecialidad] = useState("");
  const [grupo, setGrupo] = useState("");
  const [turno, setTurno] = useState("");

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const cargarSesion = async () => {
      const sesion = await AsyncStorage.getItem("@cbtis_user");
      if (sesion) {
        const d = JSON.parse(sesion);
        setNombre(d.n);
        setGrupo(d.g);
        setEspecialidad(d.e);
        setTurno(d.t);
        setIsRegistered(true);
      }
    };
    cargarSesion();

    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(floatAnim, { toValue: 1, duration: 6000, useNativeDriver: true }),
          Animated.timing(floatAnim, { toValue: 0, duration: 6000, useNativeDriver: true }),
        ]),
      ),
    ]).start();
  }, []);

  // --- FUNCIÓN CONECTADA A TU LOGICAPY ---
  const iniciarSesion = async () => {
    try {
      // PRUEBA CON EL NÚMERO: 2024001
      // Cambia 'localhost' por tu IP si usas celular físico
      const response = await fetch(`http://192.168.1.65:5000/datos_alumno/${numControl}`);
      
      if (response.ok) {
        const datos = await response.json();
        
        // Seteamos los estados con los nombres que vienen del JSON de Flask
        setNombre(datos.n);
        setApellidoP(datos.ap);
        setApellidoM(datos.am);
        setGrupo(datos.g);
        setTurno(datos.t);

        await AsyncStorage.setItem("@cbtis_user", JSON.stringify(datos));
        setIsRegistered(true);
      } else {
        alert("Número de control " + numControl + " no encontrado.");
      }
    } catch (error) {
      alert("Error: No se pudo conectar con el servidor de Docker.");
    }
  };

  const cerrarSesion = async () => {
    await AsyncStorage.removeItem("@cbtis_user");
    setIsRegistered(false);
    setNumControl("");
  };

  const moveX = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [-40, 40] });
  const moveY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 60] });

  const theme = {
    guinda: "#9e2323",
    fondo: isDarkMode ? "#000" : "#F2F2F7",
    glass: isDarkMode ? "rgba(255, 255, 255, 0.08)" : "rgba(255, 255, 255, 0.5)",
    texto: isDarkMode ? "#FFF" : "#1C1C1E",
    input: isDarkMode ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.04)",
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.fondo }}>
      <StatusBar style="light" />
      <View style={StyleSheet.absoluteFill}>
        <Animated.View style={[styles.glow, { backgroundColor: theme.guinda, top: "15%", left: -60, transform: [{ translateX: moveX }, { translateY: moveY }] }]} />
        <Animated.View style={[styles.glow, { backgroundColor: "#f03f35", bottom: "20%", right: -80, transform: [{ translateX: moveY }, { translateY: moveX }] }]} />
      </View>

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.header}>
            <Text style={[styles.mainTitle, { color: theme.texto }]}>-CBTis 149-</Text>
          </View>

          <Animated.View style={{ opacity: fadeAnim }}>
            <View style={[styles.glassCard, { backgroundColor: theme.glass }]}>
              {!isRegistered ? (
                <>
                  <Text style={styles.formLabel}>INICIO DE SESIÓN (DB DOCKER)</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.input, color: theme.texto, textAlign: 'center' }]}
                    placeholder="NÚMERO DE CONTROL"
                    placeholderTextColor="#d1d1d1"
                    keyboardType="numeric"
                    onChangeText={setNumControl}
                    value={numControl}
                  />
                  <TouchableOpacity style={[styles.btnAction, { backgroundColor: theme.guinda }]} onPress={iniciarSesion}>
                    <Text style={styles.btnText}>ENTRAR</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <View style={{ alignItems: "center" }}>
                  <QRCode 
                    value={JSON.stringify({ nc: numControl, n: nombre, g: grupo })} 
                    size={200} 
                    color={theme.guinda} 
                    backgroundColor="transparent" 
                  />
                  <Text style={[styles.userName, { color: theme.texto }]}>{nombre}</Text>
                  <Text style={{ color: "#888", marginTop: 5 }}>{especialidad}</Text>
                  <Text style={{ color: "#888" }}>{grupo} | {turno}</Text>
                  
                  <TouchableOpacity onPress={cerrarSesion} style={{ marginTop: 25 }}>
                    <Text style={{ color: theme.guinda, fontWeight: 'bold' }}>Cerrar Sesión</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 25, paddingTop: 70 },
  glow: { position: "absolute", width: 300, height: 300, borderRadius: 150, opacity: 0.2 },
  header: { alignItems: "center", marginBottom: 35 },
  mainTitle: { fontSize: 56, fontWeight: "900" },
  glassCard: { borderRadius: 40, padding: 25, borderWidth: 1, borderColor: "rgba(136, 132, 132, 0.45)" },
  formLabel: { color: "#ec3e3e", fontWeight: "900", textAlign: "center", marginBottom: 20 },
  input: { padding: 16, borderRadius: 20, marginBottom: 12, fontSize: 16 },
  btnAction: { padding: 20, borderRadius: 20, alignItems: "center", marginTop: 8 },
  btnText: { color: "white", fontWeight: "bold" },
  userName: { fontSize: 22, fontWeight: "bold", marginTop: 15, textAlign: 'center' },
});
// Este código es una aplicación React Native que implementa un sistema de registro digital para estudiantes del CBTis 149. Permite a los usuarios ingresar su información personal, generar un código QR con sus datos y navegar entre diferentes secciones de la aplicación. El diseño incluye efectos de fondo con animaciones y un estilo de vidrio esmerilado para las tarjetas de contenido.
