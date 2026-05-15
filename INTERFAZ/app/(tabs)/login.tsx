// ─── IMPORTACIONES ───────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  Animated, ActivityIndicator, Platform, ScrollView, useColorScheme
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { useApi } from '../../hooks/useApi';
import RateLimitScreen from '../../components/RateLimitScreen';

// ─── URL DEL SERVIDOR ────────────────────────────────────────────────────────
const API_URL = "https://proyectocbtis-production.up.railway.app";

// ─── MODO CLARO — imagen 1 ────────────────────────────────────────────────────
const light = {
  bg:            '#FDFCFB',
  accent:        '#69152B',
  accentMaestro: '#2E7D32',
  title:         '#2D2D2D',
  tag:           '#69152B',
  label:         '#6B6B6B',
  inputBg:       '#FFFFFF',
  inputBorder:   '#E8E4E0',
  inputText:     '#2D2D2D',
  placeholder:   '#B0A8A0',
  divider:       '#E8E4E0',
  back:          '#B0A8A0',
  termsBg:       '#FFFFFF',
  termsBorder:   '#E8E4E0',
  termsText:     '#888888',
  checkBorder:   '#69152B',
  checkLabel:    '#6B6B6B',
};

// ─── MODO OSCURO — imagen 2 ────────────────────────────────────────────────────
const dark = {
  bg:            '#121212',
  accent:        '#8C1C39',
  accentMaestro: '#2E7D32',
  title:         '#E0E0E0',
  tag:           '#8C1C39',
  label:         '#C292A1',
  inputBg:       '#1E1014',
  inputBorder:   '#2A1A1E',
  inputText:     '#E0E0E0',
  placeholder:   '#4A3A3E',
  divider:       '#2A1A1E',
  back:          '#4A3A3E',
  termsBg:       '#1E1014',
  termsBorder:   '#2A1A1E',
  termsText:     '#888888',
  checkBorder:   '#8C1C39',
  checkLabel:    '#C292A1',
};

export default function LoginScreen() {
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;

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
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000); // 6 segundos

    
    try {
      const endpoint = esMaestro ? `/api/login_maestro` : `/api/login_alumno`;

      
        // POR ESTO (OBLIGATORIO PARA LA APK):
        const response = await fetch(`https://proyectocbtis-production.up.railway.app${endpoint}`, {
          method: "POST",
          headers: { 
            'Accept': 'application/json',
            'Content-Type': 'application/json' 
          },
          body: JSON.stringify({ id: usuarioID, password: password }),
          signal: controller.signal
        });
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

        await AsyncStorage.setItem('no_control', usuarioID);
      }

      setLoading(false);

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

    } catch (error: any) {
      setLoading(false);
  // ESTO TE DIRÁ EL ERROR REAL EN LA PANTALLA DEL CELULAR:
  setErrorMsg(`Error: ${error.message} || ${JSON.stringify(error)}`);
  console.error(error);
    }
  };

  // ─── VISTA ────────────────────────────────────────────────────────────────
  return (
    <Animated.View style={[styles.container, { backgroundColor: C.bg, opacity: fadeAnim }]}>

      {rateLimited && (
        <RateLimitScreen
          retryAfter={retryAfter}
          onDismiss={() => setRateLimited(false)}
        />
      )}

      <Text style={[styles.tag, { color: C.tag }]}>
        {esMaestro ? "PERSONAL DOCENTE" : "ESTUDIANTES"}
      </Text>

      <Text style={[styles.title, { color: C.title }]}>CBTis 149.</Text>

      <View style={styles.inputContainer}>
        <Text style={[styles.label, { color: C.label }]}>
          {esMaestro ? "Número de Maestro" : "Número de Control"}
        </Text>
        <TextInput
          style={[styles.input, { backgroundColor: C.inputBg, borderColor: C.inputBorder, color: C.inputText }]}
          placeholder="Ej. 123456"
          placeholderTextColor={C.placeholder}
          keyboardType="numeric"
          value={usuarioID}
          onChangeText={setUsuarioID}
        />

        <Text style={[styles.label, { color: C.label }]}>Contraseña</Text>
        <TextInput
          style={[styles.input, { backgroundColor: C.inputBg, borderColor: C.inputBorder, color: C.inputText }]}
          placeholder="••••••••"
          placeholderTextColor={C.placeholder}
          secureTextEntry={true}
          value={password}
          onChangeText={setPassword}
        />
      </View>

      <Text style={[styles.label, { color: C.label }]}>Términos y Privacidad</Text>
      <View style={[styles.termsBox, { backgroundColor: C.termsBg, borderColor: C.termsBorder }]}>
        <ScrollView style={{ maxHeight: 100 }}>
          <Text style={[styles.termsText, { color: C.termsText }]}>
            Al acceder a esta plataforma, el usuario acepta los siguientes términos:{"\n\n"}
            <Text style={{ fontWeight: 'bold' }}>1. Privacidad de Datos:</Text> El CBTis 149 protegerá su información académica conforme a la ley vigente.{"\n\n"}
            <Text style={{ fontWeight: 'bold' }}>2. Uso Académico:</Text> Herramienta exclusiva para consulta escolar; prohibido su uso ajeno a la institución.{"\n\n"}
            <Text style={{ fontWeight: 'bold' }}>3. Responsabilidad:</Text> La cuenta es personal. El usuario es responsable de la confidencialidad de su contraseña eskeeeeeeeeeeeeeeeeeeler namiwodnoawud.{"\n\n"}
            <Text style={{ fontWeight: 'bold', color: C.accent }}>4. Sanciones y Monitoreo:</Text>
            {"\n"}El CBTis 149 se reserva el derecho de registrar las direcciones IP y el historial de acceso para garantizar la seguridad. Cualquier intento de vulnerar el sistema, realizar consultas no autorizadas o hacer un uso indebido de la información será motivo de suspensión inmediata de la cuenta y se aplicarán las sanciones administrativas o legales correspondientes conforme al reglamento interno de la institución.
          </Text>
        </ScrollView>
      </View>

      <View style={styles.checkboxContainer}>
        <TouchableOpacity
          style={[styles.checkbox, { borderColor: C.checkBorder }, aceptarTerminos && { backgroundColor: C.accent }]}
          onPress={() => setAceptarTerminos(!aceptarTerminos)}
        >
          {aceptarTerminos && <Text style={{ color: '#fff', fontSize: 10 }}>✓</Text>}
        </TouchableOpacity>
        <Text style={[styles.checkboxLabel, { color: C.checkLabel }]}>He leído y acepto las condiciones.</Text>
      </View>

      {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

      <TouchableOpacity
        style={[
          styles.button,
          { backgroundColor: esMaestro ? C.accentMaestro : C.accent },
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

      <View style={[styles.divider, { backgroundColor: C.divider }]} />

      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Text style={[styles.backText, { color: C.back }]}>← Volver</Text>
      </TouchableOpacity>

    </Animated.View>
  );
}

// ─── ESTILOS ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 48,
  },
  tag: {
    fontSize: 25,
    letterSpacing: 4,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  title: {
    fontSize: 60,
    fontWeight: '900',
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
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    width: '100%',
    height: 52,
    borderRadius: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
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
    marginTop: 24,
    marginBottom: 20,
  },
  backBtn: {
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 25,
    letterSpacing: 1,
  },
  termsBox: {
    width: '100%',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 5,
    height: 100,
    minHeight: 100,
    overflow: 'hidden',
  },
  termsText: {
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
    borderRadius: 4,
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxLabel: {
    fontSize: 13,
    flex: 1,
    flexWrap: 'wrap',
    lineHeight: 16,
  },
});