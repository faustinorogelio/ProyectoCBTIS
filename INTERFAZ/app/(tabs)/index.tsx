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
  Touchable,
  Appearance,
  View,
  Alert,
  Linking,
  Pressable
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
  input: { padding: 18, borderRadius: 18, marginBottom: 15, fontSize: 16,fontWeight: "700"},
  btnAction: { padding: 18, borderRadius: 15, alignItems: "center", marginTop: 8 ,backgroundColor: '#9e2323'},
  btnText: { color: "white", fontWeight: "bold", fontSize: 16 },
  userName: { fontSize: 26, fontWeight: "900", marginTop: 15, textAlign: 'center', color: "#666"},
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
    },

  selectionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  selectionTitle: {
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 40,
    letterSpacing: 1,
  },
  roleCard: {
    width: '100%',
    padding: 25,
    borderRadius: 25,
    borderWidth: 1,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roleText: {
    fontSize: 18,
    fontWeight: '800',
  },
  roleSubtext: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 4,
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
  const [flow, setFlow] = useState("selection");
  const [isAdminRegistered, setIsAdminRegistered] = useState(false);
  const [adminUser, setAdminUser] = useState("");
  const [adminPass, setAdminPass] = useState("");
  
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
  setErrorMsg(""); 

  if (!numControl) {
    setErrorMsg("Por favor ingresa un número de control");
    return;
  }

  try {
    
    // Añadimos un timeout para que no se quede colgado eternamente
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 8000); // 8 segundos de espera

    const response = await fetch(`${API_URL}/api/login_alumno/${numControl}`, {
      signal: controller.signal
    });
    clearTimeout(id);

    console.log("3. Respuesta recibida. Status:", response.status);

    if (response.status === 404) {
      console.log("Error 404 detectado.");
      setErrorMsg("El número de control no existe.");
      setErrorRegistro(true);
      return;
    }

    if (!response.ok) {
      console.log("Error distinto al 404:", response.status);
      throw new Error("Error en el servidor");
    }

    const datos = await response.json();

    setNombre(datos.n);
    setApellidoP(datos.ap);
    setApellidoM(datos.am);
    setGrupo(datos.g);
    setTurno(datos.t);
    setIsRegistered(true);

  } catch (error) {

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
    // Usamos el numControl que ya tenemos en el estado
    const response = await fetch(`${API_URL}/api/asistencia/${numControl}`);
    const textoRespuesta = await response.text(); // Primero leemos como texto para evitar errores de JSON
    
    console.log("Respuesta del servidor:", textoRespuesta);

    let datos;
    try {
      datos = JSON.parse(textoRespuesta);
    } catch (e) {
      throw new Error("La respuesta del servidor no es un JSON válido");
    }

    if (response.ok) {
      Alert.alert("Exito", `Asistencia registrada para: ${datos.alumno || 'Alumno'}`);
      Linking.openURL(`${API_URL}/api/asistencia/${numControl}`);
    } else {
      Alert.alert("Aviso", datos.mensaje || "No se pudo registrar.");
    }
  } catch (error) {
    console.error("Error en registrarAsistencia:", error);
    Alert.alert("Error de red", "Verifica tu conexión o el servidor.");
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
    border: isDarkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
  };


  
//hola




return (
  <View style={{ flex: 1, backgroundColor: theme.fondo }}>
    {/* FONDO ANIMADO SIEMPRE PRESENTE */}
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.glow, { backgroundColor: theme.guinda, top: "15%", left: -60, transform: [{ translateX: moveX }, { translateY: moveY }] }]} />
      <Animated.View style={[styles.glow, { backgroundColor: "#0f0c0c", bottom: "20%", right: -80, transform: [{ translateX: moveY }, { translateY: moveX }] }]} />
    </View>

    {flow === "selection" ? (
      /* --- 1. PANTALLA DE SELECCIÓN INICIAL --- */
      <View style={styles.selectionContainer}>
        <Text style={[styles.selectionTitle, { color: theme.texto }]}>IDENTIFÍCATE</Text>
        
       <Pressable 
                  onPress={() => setFlow("login")}
                  android_ripple={null} // Elimina el destello blanco en Android
                  style={({ pressed }) => [
                    styles.roleCard,
                { 
                  // Si está presionado, se oscurece un poco en lugar de blanquearse
                  backgroundColor: pressed ? 'rgba(0,0,0,0.1)' : theme.glass,
                  borderColor: theme.border,
                  opacity: 1 // Forzamos a que siempre sea opaco
                }
              ]}
            >
          <View>
            <Text style={[styles.roleText, { color: theme.texto }]}>Alumno o Padre</Text>
            <Text style={[styles.roleSubtext, { color: theme.texto }]}>Acceso a consultas y asistencia</Text>
          </View>

        </Pressable>

        <Pressable 
          style={[styles.roleCard, { backgroundColor: theme.glass, borderColor: theme.border }]}
          onPress={() => setFlow("admin")}
        >
          <View>
            <Text style={[styles.roleText, { color: theme.texto }]}>Directivo o Maestro</Text>
            <Text style={[styles.roleSubtext, { color: theme.texto }]}>Gestión administrativa</Text>
          </View>

        </Pressable>
      </View>
    ) : 
    
    flow === "admin" ? (
  /* --- NUEVA PANTALLA: LOGIN DIRECTIVOS --- */
  <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={styles.scroll}>
      
      <Pressable onPress={() => setFlow("selection")} style={{marginBottom: 20}}>
        <Text style={{color: theme.guinda, fontWeight: 'bold'}}>← Volver</Text>
      </Pressable>

      <View style={styles.header}>
        <Text style={[styles.mainTitle, { color: theme.texto }]}>PERSONAL</Text>
      </View>

      <View style={[styles.glassCard, { backgroundColor: theme.glass, borderColor: theme.border }]}>
        <Text style={styles.formLabel}>ACCESO ADMINISTRATIVO</Text>
        
        <TextInput
          style={[styles.input, { backgroundColor: theme.input, color: theme.texto }]}
          placeholder="Usuario / Correo"
          placeholderTextColor="#999"
          onChangeText={setAdminUser}
          value={adminUser}
        />

        <TextInput
          style={[styles.input, { backgroundColor: theme.input, color: theme.texto }]}
          placeholder="Contraseña"
          placeholderTextColor="#999"
          secureTextEntry={true} // Para ocultar la clave
          onChangeText={setAdminPass}
          value={adminPass}
        />

        <Pressable
          style={[styles.btnAction, { backgroundColor: theme.guinda }]}
          onPress={() => Alert.alert("Módulo", "Validando credenciales...")}
        >
          <Text style={styles.btnText}>INGRESAR AL SISTEMA</Text>
        </Pressable>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>

) :
    
    ErrorRegistro ? (
      /* --- 2. VISTA: ERROR DE USUARIO NO ENCONTRADO --- */
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: '#9e2323', fontSize: 24, fontWeight: 'bold' }}>USUARIO NO ENCONTRADO</Text>
        <Text style={{ color: theme.texto, marginTop: 10 }}>El número de control no existe</Text>
        <Pressable
          onPress={() => {
            setErrorRegistro(false);
            setNumControl("");
          }}
          style={{ marginTop: 20, padding: 15, backgroundColor: '#9e2323', borderRadius: 10 }}
        >
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>REINTENTAR</Text>
        </Pressable>
      </View>
    ) : (
      /* --- 3. VISTA: FLUJO NORMAL (LOGIN O PERFIL) --- */
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll}>
          
          <Pressable onPress={() => setFlow("selection")} style={{marginBottom: 20}}>
            <Text style={{color: theme.guinda, fontWeight: 'bold'}}>← Volver al inicio</Text>
          </Pressable>

          <View style={styles.header}>
            <Text style={[styles.mainTitle, { color: theme.texto }]}>-CBTis 149-</Text>
          </View>

          <View style={[styles.glassCard, { backgroundColor: theme.glass, borderColor: theme.border }]}>
            {!isRegistered ? (
              /* SUB-VISTA: LOGIN */
              <>
                <Text style={styles.formLabel}>INICIO DE SESIÓN</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.input, color: theme.texto, textAlign: 'center', borderWidth: 1, borderColor: theme.border }]}
                  placeholder="NÚMERO DE CONTROL"
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                  onChangeText={setNumControl}
                  value={numControl}
                />
                
                {errorMsg ? (
                  <Text style={{ color: 'red', textAlign: 'center', marginBottom: 10, fontWeight: 'bold' }}>{errorMsg}</Text>
                ) : null}

                <Pressable
                  style={[styles.btnAction, { backgroundColor: theme.guinda }]}
                  onPress={iniciarSesion}
                >
                  <Text style={styles.btnText}>ENTRAR</Text>
                </Pressable>
              </>
            ) : (
              /* SUB-VISTA: PERFIL / QR */
              <View style={{ alignItems: "center" }}>
                <View style={[styles.qrPlaceholder, {borderColor: theme.border}]}>
                  <Text style={{ color: theme.guinda, fontWeight: 'bold' }}>QR ACTIVO</Text>
                  <Text style={{ fontSize: 10, color: '#666' }}>{numControl}</Text>
                </View>

                <Text style={[styles.userName, { color: theme.texto }]}>{nombre}</Text>
                <Text style={[styles.userName, { color: theme.texto, fontSize: 18, marginTop: 2 }]}>{apellidoP} {apellidoM}</Text>
                <Text style={{ color: "#666", marginTop: 5 }}>{grupo} | {turno}</Text>

                <Pressable
                  style={[styles.btnAsistencia, { borderColor: theme.guinda }]}
                  onPress={registrarAsistencia}
                >
                  <Text style={[styles.btnAsistenciaText, { color: theme.guinda }]}>REGISTRAR ASISTENCIA</Text>
                </Pressable>

                <Pressable onPress={cerrarSesion} style={{ marginTop: 30 }}>
                  <Text style={{ color: theme.guinda, fontWeight: 'bold', fontSize: 14 }}>Cerrar Sesión</Text>
                </Pressable>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    )}
  </View>
);}