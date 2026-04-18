import React, { useEffect, useRef, useState } from "react";
import { useRouter } from 'expo-router';
import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Appearance,
  View,
  Alert,
  Linking
} from "react-native";

// Nota: En este entorno de previsualización, algunas librerías externas como 
// @expo/vector-icons o react-native-qrcode-svg podrían no resolverse directamente.
// He optimizado el código para manejar la lógica de estado y UI.

const { width } = Dimensions.get("window");

const API_URL = "https://proyectocbtis-production.up.railway.app";

export default function App() {

  const styles = StyleSheet.create({
  scroll: { padding: 25, paddingTop: 70 },
  glow: { position: "absolute", width: 300, height: 300, borderRadius: 150, opacity: 0.2 },
  header: { alignItems: "center", marginBottom: 35 },
  mainTitle: { fontSize: 40, fontWeight: "900" },
  glassCard: { borderRadius: 35, padding: 25, borderWidth: 1, borderColor: "rgba(136, 132, 132, 0.2)" },
  formLabel: { color: "#9e2323", fontWeight: "900", textAlign: "center", marginBottom: 20, letterSpacing: 1 },
  input: { padding: 16, borderRadius: 15, marginBottom: 12, fontSize: 16 },
  btnAction: { padding: 18, borderRadius: 15, alignItems: "center", marginTop: 8 },
  btnText: { color: "white", fontWeight: "bold", fontSize: 16 },
  userName: { fontSize: 20, fontWeight: "bold", marginTop: 15, textAlign: 'center' },
  qrPlaceholder: {
    width: 180,
    height: 180,
    backgroundColor: '#fff',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#eee'
  },
  btnAsistencia: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 25,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 15,
    borderWidth: 2,
    width: '100%',
    borderStyle: 'dashed'
  },
  btnAsistenciaText: {
    fontWeight: 'bold',
    fontSize: 14
    }
  });



  const router = useRouter();
  const isDarkMode = Appearance.getColorScheme() === "dark";
  const [isRegistered, setIsRegistered] = useState(false);
  const [ErrorRegistro, setErrorRegistro] = useState(false);
  const [numControl, setNumControl] = useState(""); 
  
  const [nombre, setNombre] = useState("");
  const [apellidoP, setApellidoP] = useState("");
  const [apellidoM, setApellidoM] = useState("");
  const [grupo, setGrupo] = useState("");
  const [turno, setTurno] = useState("");

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Simulación de carga de sesión
    const cargarSesionMock = async () => {
        // Lógica de carga aquí si fuera necesario
    };
    cargarSesionMock();

    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: false }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(floatAnim, { toValue: 1, duration: 6000, useNativeDriver: false }),
          Animated.timing(floatAnim, { toValue: 0, duration: 6000, useNativeDriver: false }),
        ]),
      ),
    ]).start();
  }, []);
  
  // 1. Crea un estado para el error

const [errorMsg, setErrorMsg] = useState("");

  const iniciarSesion = async () => {
  console.log("1. Botón presionado. NumControl:", numControl);
  setErrorMsg(""); 

  if (!numControl) {
    setErrorMsg("Por favor ingresa un número de control");
    return;
  }

  try {
    console.log("2. Iniciando petición a:", `${API_URL}/api/login_alumno/${numControl}`);
    
    // Añadimos un timeout para que no se quede colgado eternamente
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 8000); // 8 segundos de espera

    const response = await fetch(`${API_URL}/api/login_alumno/${numControl}`, {
      signal: controller.signal
    });
    clearTimeout(id);

    console.log("3. Respuesta recibida. Status:", response.status);

    if (response.status === 404) {
      console.log("4. Error 404 hojhoidhwnoidanw detectado.");
      setErrorMsg("El número de control no existe.");
      setErrorRegistro(true);
      return;
    }

    if (!response.ok) {
      console.log("4. Error distinto al 404:", response.status);
      throw new Error("Error en el servidor");
    }

    const datos = await response.json();
    console.log("5. Datos convertidos a JSON:", datos);

    setNombre(datos.n);
    setApellidoP(datos.ap);
    setApellidoM(datos.am);
    setGrupo(datos.g);
    setTurno(datos.t);
    setIsRegistered(true);

  } catch (error) {
    console.log("❌ ERROR CAPTURADO:", (error as Error).message);
    if ((error as Error).name === 'AbortError') {
      setErrorMsg("El servidor tardó mucho en responder.");
    } else {
      setErrorMsg("No se pudo conectar con el servidor.");
    }
  }
};

  // FUNCIÓN: Registrar Asistencia (La que faltaba)
  const registrarAsistencia = async () => {
    try {
      const response = await fetch(`${API_URL}/api/asistencia/${numControl}`);
      const datos = await response.json();
      if (response.ok) {
        Alert.alert("Éxito", `Asistencia registrada para ${datos.alumno}`);
      } else {
        Alert.alert("Error", datos.mensaje);
      }
    } catch (error) {
      Alert.alert("Error", "No se pudo registrar la asistencia.");
    }
  };

  const cerrarSesion = () => {
    setIsRegistered(false);
    setNumControl("");
    setNombre("");
    setApellidoP("");
    setApellidoM("");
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
    {ErrorRegistro ? (
      // USUARIO NO ENCONTRADO
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
        <Text style={{ color: '#9e2323', fontSize: 24, fontWeight: 'bold' }}>
          USUARIO NO ENCONTRADO
        </Text>
        <Text style={{ color: '#fff', marginTop: 10 }}>
          El número de control no existe en el CBTis 149
        </Text>
        <TouchableOpacity
          onPress={() => {
            Linking.openURL('https://proyectocbtis-production.up.railway.app');
          }}
          style={{ marginTop: 20, padding: 15, backgroundColor: '#9e2323', borderRadius: 10 }}
        >
          <Text style={{ color: '#fff' }}>REINTENTAR</Text>
        </TouchableOpacity>
      </View>
    ) : (
      // APP NORMAL
      <>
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
                backgroundColor: "#0f0c0c",
                bottom: "20%",
                right: -80,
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

            <Animated.View style={{ opacity: 1 }}>
              <View style={[styles.glassCard, { backgroundColor: theme.glass }]}>
                
                {/* LOGIN */}
                {!numControl ? (
                  <>
                    <Text style={styles.formLabel}>INICIO DE SESIÓN</Text>

                    <TextInput
                      style={[
                        styles.input,
                        {
                          backgroundColor: theme.input,
                          color: theme.texto,
                          textAlign: 'center',
                        },
                      ]}
                      placeholder="NÚMERO DE CONTROL"
                      placeholderTextColor="#999"
                      keyboardType="numeric"
                      onChangeText={setNumControl}
                      value={numControl}
                    />

                    <TouchableOpacity
                      style={[styles.btnAction, { backgroundColor: theme.guinda }]}
                      onPress={iniciarSesion}
                    >
                      <Text style={styles.btnText}>ENTRAR</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  // USUARIO LOGUEADO
                  <View style={{ alignItems: "center" }}>
                    <View style={styles.qrPlaceholder}>
                      <Text style={{ color: theme.guinda, fontWeight: 'bold' }}>
                        QR ACTIVO
                      </Text>
                      <Text style={{ fontSize: 10, color: '#666' }}>
                        {numControl}
                      </Text>
                    </View>

                    <Text style={[styles.userName, { color: theme.texto }]}>
                      {nombre}
                    </Text>
                    <Text style={[styles.userName, { color: theme.texto, marginTop: 2 }]}>
                      {apellidoP} {apellidoM}
                    </Text>
                    <Text style={{ color: "#666", marginTop: 5 }}>
                      {grupo} | {turno}
                    </Text>

                    <TouchableOpacity
                      style={[styles.btnAsistencia, { borderColor: theme.guinda }]}
                      onPress={registrarAsistencia}
                    >
                      <Text style={[styles.btnAsistenciaText, { color: theme.guinda }]}>
                        REGISTRAR ASISTENCIA PRUEBA
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={cerrarSesion} style={{ marginTop: 30 }}>
                      <Text style={{ color: theme.guinda, fontWeight: 'bold', fontSize: 14 }}>
                        Cerrar Sesión
                      </Text>
                    </TouchableOpacity>

                    {errorMsg && (
                      <Text style={{ color: 'red', textAlign: 'center', marginTop: 10, fontWeight: 'bold' }}>
                        {errorMsg}
                      </Text>
                    )}
                  </View>
                )}
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </>
    )}
  </View>
);}
