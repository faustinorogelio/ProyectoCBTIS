// ─── IMPORTACIONES ───────────────────────────────────────────────────────────
// React y hooks: useState guarda datos, useEffect ejecuta al cargar, useRef guarda la animación
import React, { useState, useEffect, useRef } from 'react';
// Componentes visuales de React Native
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  Animated, ActivityIndicator, Platform, ScrollView // <--- Añade ScrollView aquí
} from 'react-native';
// useLocalSearchParams recibe parámetros de la pantalla anterior (rol)
// useRouter permite navegar entre pantallas
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
// ─── URL DEL SERVIDOR ─────────────────────────────────────────────────────────
// Dirección de tu servidor en Railway, se reutiliza en todas las peticiones
const API_URL = "https://proyectocbtis-production.up.railway.app"; 

export default function LoginScreen() {
  const [aceptarTerminos, setAceptarTerminos] = useState(false);
  // ─── PARÁMETROS Y NAVEGACIÓN ───────────────────────────────────────────────
  // rol recibe 'alumno' o 'maestro' desde el index
  const { rol } = useLocalSearchParams();
  // router permite hacer push/replace para cambiar de pantalla
  const router = useRouter();
  // true si es maestro, false si es alumno — se usa en todo el componente
  const esMaestro = rol === 'maestro';

  // ─── ESTADOS ──────────────────────────────────────────────────────────────
  // Guarda el número de control o nómina que escribe el usuario
  const [usuarioID, setUsuarioID] = useState("");
  // Controla si mostrar el spinner de carga en el botón
  const [loading, setLoading] = useState(false);
  // Guarda el mensaje de error si algo falla
  const [errorMsg, setErrorMsg] = useState("");
  // Guarda la contraseña que escribe el usuario
  const [password, setPassword] = useState("");
  // Animación que empieza en 0 (invisible) para hacer el fade de entrada
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // ─── ANIMACIÓN DE ENTRADA ─────────────────────────────────────────────────
  // Se ejecuta una sola vez al abrir la pantalla (por el [])
  // Anima de 0 a 1 en 600ms haciendo que la pantalla aparezca suavemente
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

    // 🔔 CAMBIO CLAVE AQUÍ:
    // Necesitas pasarle el projectId que sacas de tu app.json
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

  // ─── FUNCIÓN DE LOGIN ─────────────────────────────────────────────────────
  const manejarLogin = async () => {

    // Limpia errores anteriores
    setErrorMsg("");
    

    // Valida que ambos campos estén llenos antes de mandar al servidor
    if (!usuarioID || !password) {
      setErrorMsg("Completa todos los campos.");
      return;
    }

    // Activa el spinner y bloquea el botón
    setLoading(true);

    try {
      // Elige la ruta del servidor según si es maestro o alumno
      const endpoint = esMaestro ? `/api/login_maestro/` : `/api/login_alumno/`;
      
      // Manda el número y contraseña al servidor en formato JSON
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ id: usuarioID, password: password })
      });

      // 404 = el usuario no existe en la base de datos
      if (response.status === 404) {
        setErrorMsg(esMaestro ? "Número de maestro no encontrado" : "El alumno no existe");
        setLoading(false);
        return;
      }

      // 401 = contraseña incorrecta
      if (response.status === 401) {
        setErrorMsg("Contraseña incorrecta. Inténtalo de nuevo.");
        setLoading(false);
        return;
      }
      
      // Cualquier otro error del servidor
      if (!response.ok) throw new Error("Error en el servidor");

      // Login exitoso — apaga el spinner
      const datos = await response.json();
      if (!esMaestro) {
        try {
          const token = await registerForPushNotificationsAsync();
          if (token) {
            // Guardamos el token en la base de datos vinculándolo al alumno
            await fetch(`${API_URL}/api/guardar_token`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ no_control: usuarioID, token: token })
            });
            console.log("Token guardado correctamente:", token);
          }
        } catch (tokenErr) {
          console.log("Error silencioso al registrar token:", tokenErr);
          // No bloqueamos el login si falla el token, el alumno debe poder entrar
        }
      }
      setLoading(false);

// ... dentro de manejarLogin, después de const datos = await response.json();

// Redirige al dashboard según el rol, pasando los datos del usuario
if (esMaestro) {
  router.replace({
    pathname: "./maestro_dashboard",
    params: { 
      // --- AJUSTE AQUÍ: Coincidir con lo que envía login_maestro en app.py ---
      nombre: datos.nombreProfesor, 
      apellido_paterno: datos.ap_paterno,
      apellido_materno: datos.ap_materno,
      esAdmin: datos.esAdmin,
      numEmpleado: usuarioID // Usamos el ID con el que se logueó

    }
  });
} else {
  router.replace({
      pathname: "./alumno_dashboard",
      params: { 
          id: datos.id,
          nombre: datos.nombre, 
          apellido_paterno: datos.ap_paterno, // Antes era ap_pat
          apellido_materno: datos.ap_materno, // Antes era ap_mat
          // grado: datos.grado, // Nota: Si no incluiste 'grado' en el SELECT, no vendrá aquí
          grupo: datos.grupo,         // Ahora viene de la tabla grupo
          aula: datos.aula,           // Nuevo campo disponible
          especialidad: datos.especialidad, 
          enLaEscuela: datos.enLaEscuela,// Nuevo campo disponible
          numControl: usuarioID 
      }
  });
}
    } catch (error) {
      // Error de red o del servidor inesperado
      setLoading(false);
      setErrorMsg("Error de conexión. Revisa el servidor.");
      console.error(error);
    }
  };

  // ─── VISTA ────────────────────────────────────────────────────────────────
  return (
    // Animated.View aplica el fadeAnim — toda la pantalla aparece con fade
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>

      {/* Etiqueta pequeña roja — cambia según el rol */}
      <Text style={styles.tag}>
        {esMaestro ? "PERSONAL DOCENTE" : "ESTUDIANTES"}
      </Text>

      {/* Título principal */}
      <Text style={styles.title}>CBTis 149.</Text>

      {/* Contenedor de los inputs */}
      <View style={styles.inputContainer}>

        {/* PRIMERO — Número según rol */}
        <Text style={styles.label}>
          {esMaestro ? "Número de Maestro" : "Número de Control"}
        </Text>
        <TextInput
          style={styles.input}
          placeholder="Ej. 123456"
          placeholderTextColor="#444"
          keyboardType="numeric"       // Abre teclado numérico en móvil
          value={usuarioID}
          onChangeText={setUsuarioID}  // Actualiza el estado al escribir
        />

        {/* DESPUÉS — Contraseña */}
        <Text style={styles.label}>Contraseña</Text>
        <TextInput
          style={styles.input}
          placeholder="••••••••"
          placeholderTextColor="#444"
          secureTextEntry={true}      // Oculta los caracteres escritos
          value={password}
          onChangeText={setPassword}  // Actualiza el estado al escribir
        />

      </View>

{/* --- BLOQUE DE TÉRMINOS --- */}
      <Text style={styles.label}>Términos y Privacidad</Text>
      <View style={styles.termsBox}>
        <ScrollView style={{ maxHeight: 80 }}> 
          <Text style={styles.termsText}>
            Al acceder a la plataforma del CBTis 149, el usuario acepta que sus datos
            serán utilizados exclusivamente para fines académicos. Queda prohibido
            compartir credenciales de acceso. La institución se reserva el derecho
            de suspender cuentas por uso indebido.
          </Text>
        </ScrollView>
      </View>

      <View style={styles.checkboxContainer}>
        <TouchableOpacity
          style={[
            styles.button, 
            { backgroundColor: esMaestro ? '#2c3e50' : '#9e2323' },
            !aceptarTerminos && { opacity: 0.4 } // Se ve desactivado
          ]}
          onPress={manejarLogin}
          disabled={loading || !aceptarTerminos} // <--- NO deja presionar si no aceptó
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>INICIAR SESIÓN</Text>
          )}
        </TouchableOpacity>
        <Text style={styles.checkboxLabel}>Acepto los términos y condiciones</Text>
      </View>

      {/* Mensaje de error — solo aparece si errorMsg tiene texto */}
      {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

      {/* Botón de login — guinda para alumno, azul oscuro para maestro */}
      <TouchableOpacity
        style={[styles.button, { backgroundColor: esMaestro ? '#2c3e50' : '#9e2323' }]}
        onPress={manejarLogin}   // Llama a la función de login
        disabled={loading}       // Se desactiva mientras carga para evitar doble envío
      >
        {/* Muestra spinner mientras carga, texto cuando está listo */}
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>INICIAR SESIÓN</Text>
        )}
      </TouchableOpacity>

      {/* Línea divisora decorativa */}
      <View style={styles.divider} />

      {/* Botón volver — regresa a la pantalla anterior sin necesitar ruta */}
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Text style={styles.backText}>← Volver</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── ESTILOS ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  termsBox: {
  width: '100%',
  backgroundColor: '#111', 
  padding: 10,
  borderRadius: 8,
  borderWidth: 1,
  borderColor: '#222',
  marginTop: 5,
  // 💡 Ajuste para Web:
  height: 100, 
  minHeight: 100, // Forzamos a que no se colapse a 0
  overflow: 'hidden', // Evita que el texto se salga del cuadro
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
    marginVertical: 12, // Ajustado para que no use tanto espacio
    width: '100%' 
  },
  // Los demás estilos (checkbox, checkboxChecked, etc.) se quedan igual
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
    flex: 1,           // <--- IMPORTANTE: Toma el espacio sobrante
    flexWrap: 'wrap',  // <--- IMPORTANTE: Hace que el texto baje al siguiente renglón
    lineHeight: 16,
  },
  link: { 
    color: '#9e2323', 
    fontWeight: 'bold', 
    textDecorationLine: 'underline' 
  },

  // Fondo negro, contenido alineado a la izquierda y centrado verticalmente
  container: {
    flex: 1,
    backgroundColor: '#0d0d0d',
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 48,
  },

  // Etiqueta roja pequeña con letras separadas
  tag: {
    fontSize: 25,
    letterSpacing: 4,
    color: '#9e2323',
    textTransform: 'uppercase',
    marginBottom: 8,
  },

  // Título grande en itálica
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

  // Campo de texto oscuro con borde sutil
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

  // Botón ancho con esquinas redondeadas (color cambia por rol)
  button: {
    width: '100%',
    height: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },

  // Texto del botón en mayúsculas con espaciado
  buttonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
  },

  // Mensaje de error en rojo
  errorText: {
    color: '#ff4444',
    fontSize: 12,
    marginBottom: 8,
    marginTop: 4,
  },

  // Línea gris decorativa entre botón y volver
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: '#1a1a1a',
    marginTop: 24,
    marginBottom: 20,
  },

  // Contenedor del botón volver
  backBtn: {
    alignSelf: 'flex-start',
  },

  // Texto volver en gris discreto
  backText: {
    color: '#444444',
    fontSize: 25,
    letterSpacing: 1,

  },
});

