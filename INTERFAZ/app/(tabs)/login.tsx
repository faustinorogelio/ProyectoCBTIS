// IMPORTACIONES 
import React, { useState, useEffect, useRef } from 'react';
// Componentes visuales de React Native
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  Animated, ActivityIndicator, Platform, ScrollView // <--- Añade ScrollView aquí
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
<<<<<<< HEAD
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
//  URL
=======
// AsyncStorage guarda datos localmente en el dispositivo (persiste aunque se cierre la app)
import AsyncStorage from '@react-native-async-storage/async-storage';
// useApi detecta automáticamente el error 429 y expone el estado para mostrar RateLimitScreen
import { useApi } from '../../hooks/useApi';
// RateLimitScreen muestra el overlay con cuenta regresiva cuando el backend bloquea al usuario
import RateLimitScreen from '../../components/RateLimitScreen';

// ─── URL DEL SERVIDOR ─────────────────────────────────────────────────────────
// Dirección de tu servidor en Railway, se reutiliza en todas las peticiones
>>>>>>> 10629fa (Agregar rate limiter)
const API_URL = "https://proyectocbtis-production.up.railway.app"; 

export default function LoginScreen() {
  const [aceptarTerminos, setAceptarTerminos] = useState(false);
  //  PARÁMETROS Y NAVEGACIÓN
  // rol recibe 'alumno' o 'maestro' desde el index
  const { rol } = useLocalSearchParams();
  // router permite hacer push/replace para cambiar de pantalla
  const router = useRouter();
  // true si es maestro, false si es alumno
  const esMaestro = rol === 'maestro';

<<<<<<< HEAD
  //  ESTADOS 
  // Guarda el número de control
=======
  // ─── RATE LIMITER ─────────────────────────────────────────────────────────
  // fetchApi reemplaza fetch — detecta 429 automáticamente
  // rateLimited se vuelve true cuando el backend bloquea al usuario
  // setRateLimited permite resetear el estado cuando termina la cuenta regresiva
  // retryAfter son los segundos que debe esperar el usuario
  const { fetchApi, rateLimited, setRateLimited, retryAfter } = useApi();

  // ─── ESTADOS ──────────────────────────────────────────────────────────────
  // Guarda el número de control o nómina que escribe el usuario
>>>>>>> 10629fa (Agregar rate limiter)
  const [usuarioID, setUsuarioID] = useState("");
  // Controla si mostrar el spinner de carga
  const [loading, setLoading] = useState(false);
  // Guarda el mensaje de error si algo falla
  const [errorMsg, setErrorMsg] = useState("");
  // Guarda la contraseña
  const [password, setPassword] = useState("");
  // Animación
  const fadeAnim = useRef(new Animated.Value(0)).current;

  //  ANIMACIÓN DE ENTRADA
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);


  async function registerForPushNotificationsAsync() {
  let token;
  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      alert('¡Aviso! No recibirás notificaciones porque los permisos fueron denegados.');
      return null;
    }

    try {
      token = (await Notifications.getExpoPushTokenAsync({
        projectId: "b52a00eb-ca79-4dd6-a487-426402d736f3", // El que tienes en tu app.json
      })).data;
      console.log("Token generado:", token);
    } catch (e) {
      console.log("Error al generar token:", e);
    }

  } else {
    console.log('Debes usar un dispositivo físico para notificaciones');
  }

  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }
  return token;
}

  //  LOGIN 
  const manejarLogin = async () => {

    // Limpia errores 
    setErrorMsg("");
    
    if (!usuarioID || !password) {
      setErrorMsg("Completa todos los campos.");
      return;
    }

    setLoading(true);

    try {
      // Elige la ruta del servidor según si es maestro o alumno
      const endpoint = esMaestro ? `/api/login_maestro/` : `/api/login_alumno/`;
<<<<<<< HEAD
      // Manda el número y contraseña al servidor en formato JSON
      const response = await fetch(`${API_URL}${endpoint}`, {
=======
      
      // fetchApi reemplaza fetch — si el servidor responde 429 lo detecta
      // automáticamente, pone rateLimited en true y regresa null
      const response = await fetchApi(`${API_URL}${endpoint}`, {
>>>>>>> 10629fa (Agregar rate limiter)
        method: "POST",
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: usuarioID, password: password })
      });
<<<<<<< HEAD
      if (response.status ===404) {
=======

      // null significa que fue bloqueado por rate limit — RateLimitScreen aparece solo
      if (!response) {
        setLoading(false);
        return;
      }

      // 404 = el usuario no existe en la base de datos
      if (response.status === 404) {
>>>>>>> 10629fa (Agregar rate limiter)
        setErrorMsg(esMaestro ? "Número de maestro no encontrado" : "El alumno no existe");
        setLoading(false);
        return;
      }
      if (response.status===401) {
        setErrorMsg("Contraseña incorrecta. Inténtalo de nuevo.");
        setLoading(false);
        return;
      }
      if (!response.ok) throw new Error("Error en el servidor");
      const datos = await response.json();
      if (!esMaestro) {
        try {
          const token = await registerForPushNotificationsAsync();
          if (token) {
            await fetch(`${API_URL}/api/guardar_token`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ no_control: usuarioID, token: token })
            });
            console.log("Token guardado correctamente:", token);
          }
        } catch (tokenErr) {
          console.log("Error silencioso al registrar token:", tokenErr);
        }
      }
      setLoading(false);

<<<<<<< HEAD
=======
      // Guardamos el no_control en AsyncStorage para que useApi lo mande
      // como header X-No-Control en todas las peticiones futuras,
      // así el rate limiter identifica al usuario por su ID y no por IP
      if (!esMaestro) {
        await AsyncStorage.setItem('no_control', usuarioID);
      }

      // Redirige al dashboard según el rol, pasando los datos del usuario
      if (esMaestro) {
        router.replace({
          pathname: "./maestro_dashboard",
          params: { nombre: datos.n, id: usuarioID }
        });
      } else {
        router.replace({
          pathname: "/(tabs)/alumno_dashboard",
          params: { 
            id: datos.id,
            nombre: datos.nombre, 
            apellido_paterno: datos.ap_pat,
            apellido_materno: datos.ap_mat,
            grado: datos.grado,
            grupo: datos.grupo,
            numControl: usuarioID 
          }
        });
      }
>>>>>>> 10629fa (Agregar rate limiter)

if (esMaestro) {
  router.replace({
    pathname: "./maestro_dashboard",
    params: { 
      // --- AJUSTE AQUÍ: Coincidir con lo que envía login_maestro en app.py ---
      nombre: datos.nombreProfesor, 
      apellido_paterno: datos.ap_paterno,
      apellido_materno: datos.ap_materno,
      esAdmin: datos.esAdmin,
      numEmpleado: usuarioID 
    }
  });
} else {
  router.replace({
      pathname: "./alumno_dashboard",
      params: { 
          id: datos.id,
          nombre: datos.nombre, 
          apellido_paterno: datos.ap_paterno,
          apellido_materno: datos.ap_materno,
          grupo: datos.grupo,         
          aula: datos.aula,          
          especialidad: datos.especialidad, 
          enLaEscuela: datos.enLaEscuela,
          numControl: usuarioID 
      }
  });
}
    } catch (error) {
      setLoading(false);
      setErrorMsg("Error de conexión. Revisa el servidor.");
      console.error(error);
    }
  };

  //  VISTA 
    return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>

<<<<<<< HEAD
=======
      {/* Overlay de rate limit — aparece automáticamente cuando rateLimited es true
          Se cierra solo cuando termina la cuenta regresiva */}
      {rateLimited && (
        <RateLimitScreen
          retryAfter={retryAfter}
          onDismiss={() => setRateLimited(false)}
        />
      )}

      {/* Etiqueta pequeña roja — cambia según el rol */}
>>>>>>> 10629fa (Agregar rate limiter)
      <Text style={styles.tag}>
        {esMaestro ? "PERSONAL DOCENTE" : "ESTUDIANTES"}
      </Text>

      {/* Título principal */}
      <Text style={styles.title}>CBTis 149.</Text>

      {/* Contenedor de inputs */}
      <View style={styles.inputContainer}>
        <Text style={styles.label}>
          {esMaestro ? "Número de Maestro" : "Número de Control"}
        </Text>
        <TextInput
          style={styles.input}
          placeholder="Ej. 123456"
          placeholderTextColor="#444"
          keyboardType="numeric"
          value={usuarioID}
          onChangeText={setUsuarioID}
        />

        <Text style={styles.label}>Contraseña</Text>
        <TextInput
          style={styles.input}
          placeholder="••••••••"
          placeholderTextColor="#444"
          secureTextEntry={true}
          value={password}
          onChangeText={setPassword}
        />
      </View>

      {/* CUADRO DE TÉRMINOS */}
      <Text style={styles.label}>Términos y Privacidad</Text>
      <View style={styles.termsBox}>
  <ScrollView style={{ maxHeight: 100 }}> 
    <Text style={styles.termsText}>
      Al acceder a esta plataforma, el usuario acepta los siguientes términos:{"\n\n"}
      <Text style={{ fontWeight: 'bold' }}>1. Privacidad de Datos:</Text> El CBTis 149 protegerá su información académica conforme a la ley vigente.{"\n\n"}
      <Text style={{ fontWeight: 'bold' }}>2. Uso Académico:</Text> Herramienta exclusiva para consulta escolar; prohibido su uso ajeno a la institución.{"\n\n"}
      <Text style={{ fontWeight: 'bold' }}>3. Responsabilidad:</Text> La cuenta es personal. El usuario es responsable de la confidencialidad de su contraseña.{"\n\n"}
    {"\n\n"}
<Text style={{ fontWeight: 'bold', color: '#9e2323' }}>4. Sanciones y Monitoreo:</Text> 
{"\n"}
El CBTis 149 se reserva el derecho de registrar las direcciones IP y el historial de acceso para garantizar la seguridad. 
Cualquier intento de vulnerar el sistema, realizar consultas no autorizadas o hacer un uso indebido de la información será motivo de suspensión inmediata de la cuenta y se aplicarán las sanciones administrativas o legales correspondientes conforme al reglamento interno de la institución.
    </Text>
  </ScrollView>
</View>
      <View style={styles.checkboxContainer}>
        <TouchableOpacity 
          style={[styles.checkbox, aceptarTerminos && styles.checkboxChecked]} 
          onPress={() => setAceptarTerminos(!aceptarTerminos)}
        >
          {aceptarTerminos && <Text style={{color: '#fff', fontSize: 10}}>✓</Text>}
        </TouchableOpacity>
        <Text style={styles.checkboxLabel}>He leído y acepto las condiciones.</Text>
      </View>

      {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

      <TouchableOpacity
        style={[
          styles.button, 
          { backgroundColor: esMaestro ? '#2c3e50' : '#9e2323' },
          (!aceptarTerminos || loading) && { opacity: 0.5 } 
        ]}
        onPress={manejarLogin}
        disabled={loading || !aceptarTerminos} 
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>INICIAR SESIÓN</Text>
        )}
      </TouchableOpacity>

      <View style={styles.divider} />

      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Text style={styles.backText}>← Volver</Text>
      </TouchableOpacity>

    </Animated.View>
  );
}

// ESTILOS
const styles = StyleSheet.create({
  termsBox: {
  width: '100%',
  backgroundColor: '#111', 
  padding: 10,
  borderRadius: 8,
  borderWidth: 1,
  borderColor: '#222',
  marginTop: 5,
  // Ajuste para Web:
  height: 100, 
  minHeight: 100, 
  overflow: 'hidden', 
},

  termsText: {
    color: '#888',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'justify',
  },
checkboxContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginVertical: 12,
    width: '100%',       
    paddingRight: 10,   
  },
  
  checkbox: { 
    width: 20, 
    height: 20, 
    borderWidth: 2, 
    borderColor: '#9e2323', 
    borderRadius: 4, 
    marginRight: 10, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  checkboxChecked: { 
    backgroundColor: '#9e2323' 
  },
  checkboxLabel: { 
    color: '#666', 
    fontSize: 13,
    flex: 1,           
    flexWrap: 'wrap', 
    lineHeight: 16,
  },
  link: { 
    color: '#9e2323', 
    fontWeight: 'bold', 
    textDecorationLine: 'underline' 
  },

  // Fondo negro
  container: {
    flex: 1,
    backgroundColor: '#0d0d0d',
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 48,
  },

  tag: {
    fontSize: 25,
    letterSpacing: 4,
    color: '#9e2323',
    textTransform: 'uppercase',
    marginBottom: 8,
  },

  // Título 
  title: {
    fontSize: 60,
    fontWeight: '900',
    color: '#ffffff',
    fontStyle: 'italic',
    marginBottom: 36,
  },

  // Contenedor que agrupa los dos inputs
  inputContainer: {
    width: '100%',
    marginBottom: 8,
  },

  // Label encima de cada input
  label: {
    fontSize: 15,
    letterSpacing: 2,
    color: '#666666',
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 16,
  },


  input: {
    width: '100%',
    height: 52,
    backgroundColor: '#111111',
    borderRadius: 8,
    paddingHorizontal: 16,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: '#1e1e1e',
    fontSize: 14,
  },

  // Botón ancho
  button: {
    width: '100%',
    height: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },

  // Texto del botón 
  buttonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
  },

  // Mensaje de error 
  errorText: {
    color: '#ff4444',
    fontSize: 12,
    marginBottom: 8,
    marginTop: 4,
  },

 
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: '#1a1a1a',
    marginTop: 24,
    marginBottom: 20,
  },

  // Botón volver
  backBtn: {
    alignSelf: 'flex-start',
  },

  backText: {
    color: '#444444',
    fontSize: 25,
    letterSpacing: 1,

  },
});

