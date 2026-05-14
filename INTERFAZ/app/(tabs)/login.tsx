// ─── IMPORTACIONES ───────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  Animated, ActivityIndicator, Platform, ScrollView
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { useApi } from '../../hooks/useApi';
import RateLimitScreen from '../../components/RateLimitScreen';

// ─── URL DEL SERVIDOR ────────────────────────────────────────────────────────
const API_URL = "https://proyectocbtis-production.up.railway.app";

export default function LoginScreen() {
  const [aceptarTerminos, setAceptarTerminos] = useState(false);
  const { rol } = useLocalSearchParams();
  const router = useRouter();
  const esMaestro = rol === 'maestro';

  // ─── RATE LIMITER ─────────────────────────────────────────────────────────
  const { fetchApi, rateLimited, setRateLimited, retryAfter } = useApi();

  // ─── ESTADOS ──────────────────────────────────────────────────────────────
  const [usuarioID, setUsuarioID] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [password, setPassword] = useState("");
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // ─── ANIMACIÓN DE ENTRADA ─────────────────────────────────────────────────
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  // ─── PUSH NOTIFICATIONS ───────────────────────────────────────────────────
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
          projectId: "b52a00eb-ca79-4dd6-a487-426402d736f3",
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
    setErrorMsg("");

    if (!usuarioID || !password) {
      setErrorMsg("Completa todos los campos.");
      return;
    }

    setLoading(true);

    try {
      const endpoint = esMaestro ? `/api/login_maestro/` : `/api/login_alumno/`;

      // fetchApi detecta 429 automáticamente
      const response = await fetchApi(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: usuarioID, password: password })
      });

      // null = bloqueado por rate limit
      if (!response) {
        setLoading(false);
        return;
      }

      if (response.status === 404) {
        setErrorMsg(esMaestro ? "Número de maestro no encontrado" : "El alumno no existe");
        setLoading(false);
        return;
      }

      if (response.status === 401) {
        setErrorMsg("Contraseña incorrecta. Inténtalo de nuevo.");
        setLoading(false);
        return;
      }

      if (!response.ok) throw new Error("Error en el servidor");

      const datos = await response.json();

      // Registrar token de push notifications (solo alumnos)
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

        // Guardamos no_control para el rate limiter
        await AsyncStorage.setItem('no_control', usuarioID);
      }

      setLoading(false);

      // Redirige según rol
      if (esMaestro) {
        router.replace({
          pathname: "./maestro_dashboard",
          params: {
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

  // ─── VISTA ────────────────────────────────────────────────────────────────
  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>

      {/* Overlay rate limit */}
      {rateLimited && (
        <RateLimitScreen
          retryAfter={retryAfter}
          onDismiss={() => setRateLimited(false)}
        />
      )}

      <Text style={styles.tag}>
        {esMaestro ? "PERSONAL DOCENTE" : "ESTUDIANTES"}
      </Text>

      <Text style={styles.title}>CBTis 149.</Text>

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

      {/* Términos y privacidad */}
      <Text style={styles.label}>Términos y Privacidad</Text>
      <View style={styles.termsBox}>
        <ScrollView style={{ maxHeight: 100 }}>
          <Text style={styles.termsText}>
            Al acceder a esta plataforma, el usuario acepta los siguientes términos:{"\n\n"}
            <Text style={{ fontWeight: 'bold' }}>1. Privacidad de Datos:</Text> El CBTis 149 protegerá su información académica conforme a la ley vigente.{"\n\n"}
            <Text style={{ fontWeight: 'bold' }}>2. Uso Académico:</Text> Herramienta exclusiva para consulta escolar; prohibido su uso ajeno a la institución.{"\n\n"}
            <Text style={{ fontWeight: 'bold' }}>3. Responsabilidad:</Text> La cuenta es personal. El usuario es responsable de la confidencialidad de su contraseña.{"\n\n"}
            <Text style={{ fontWeight: 'bold', color: '#9e2323' }}>4. Sanciones y Monitoreo:</Text>
            {"\n"}El CBTis 149 se reserva el derecho de registrar las direcciones IP y el historial de acceso para garantizar la seguridad. Cualquier intento de vulnerar el sistema, realizar consultas no autorizadas o hacer un uso indebido de la información será motivo de suspensión inmediata de la cuenta y se aplicarán las sanciones administrativas o legales correspondientes conforme al reglamento interno de la institución.
          </Text>
        </ScrollView>
      </View>

      <View style={styles.checkboxContainer}>
        <TouchableOpacity
          style={[styles.checkbox, aceptarTerminos && styles.checkboxChecked]}
          onPress={() => setAceptarTerminos(!aceptarTerminos)}
        >
          {aceptarTerminos && <Text style={{ color: '#fff', fontSize: 10 }}>✓</Text>}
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

// ─── ESTILOS ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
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
  title: {
    fontSize: 60,
    fontWeight: '900',
    color: '#ffffff',
    fontStyle: 'italic',
    marginBottom: 36,
  },
  inputContainer: {
    width: '100%',
    marginBottom: 8,
  },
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
  button: {
    width: '100%',
    height: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
  },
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
  backBtn: {
    alignSelf: 'flex-start',
  },
  backText: {
    color: '#444444',
    fontSize: 25,
    letterSpacing: 1,
  },
  termsBox: {
    width: '100%',
    backgroundColor: '#111',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#222',
    marginTop: 5,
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
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#9e2323',
  },
  checkboxLabel: {
    color: '#666',
    fontSize: 13,
    flex: 1,
    flexWrap: 'wrap',
    lineHeight: 16,
  },
});
