import React, { useState, useEffect } from 'react'; // 👈 Asegúrate de importar useEffect
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  useColorScheme, ActivityIndicator, Alert, KeyboardAvoidingView, Platform
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function CodigoAsistencia() {
  const scheme = useColorScheme();
  const params = useLocalSearchParams();
  const router = useRouter();

  // Estados locales para el formulario
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(false);

  // 🛡️ ESTADOS PERSISTENTES DE RENDERIZADO: El ancla para que no se vuelvan undefined
  const [idEstudianteSeguro, setIdEstudianteSeguro] = useState<string>('');
  const [claseIdSeguro, setClaseIdSeguro] = useState<string>('');
  const [nombreAlumnoSeguro, setNombreAlumnoSeguro] = useState<string>('');
  const [numControlSeguro, setNumControlSeguro] = useState<string>('');

  // 🔎 EFECTO CAPTURADOR CENTRAL: Se ejecuta en cuanto la pantalla recibe CUALQUIER dato
  useEffect(() => {
    console.log("[DEBUG DESTINO] Params recibidos completos en URL:", params);

    // Intentamos capturar el estudiante_id de cualquier variante posible en el objeto params
    const idDetectado = params.estudiante_id || (params as any).id;
    if (idDetectado && String(idDetectado) !== 'undefined' && String(idDetectado) !== 'NaN') {
      setIdEstudianteSeguro(String(idDetectado));
    }

    if (params.clase_id) setClaseIdSeguro(String(params.clase_id));
    if (params.nombre_alumno) setNombreAlumnoSeguro(String(params.nombre_alumno));
    if (params.numControl) setNumControlSeguro(String(params.numControl));
  }, [params]); // Se dispara cada vez que los params muten o se actualicen

  // Colores del tema adaptados a tu diseño
  const isDark = scheme === 'dark';
  const bg = isDark ? '#121212' : '#FDFCFB';
  const card = isDark ? '#1E1014' : '#FFFFFF';
  const text = isDark ? '#E0E0E0' : '#2D2D2D';
  const textMuted = isDark ? '#C292A1' : '#6B6B6B';
  const accent = isDark ? '#8C1C39' : '#69152B';
  const inputBorder = isDark ? '#2A1A1E' : '#E8E4E0';

  const manejarEnvioCodigo = async () => {
    if (!codigo.trim() || codigo.trim().length !== 4) {
      Alert.alert("Código Inválido", "Por favor ingresa el código exacto de 4 dígitos proporcionado por el profesor.");
      return;
    }

    // 🚨 VALIDACIÓN USANDO NUESTROS ESTADOS BLINDADOS CONTRA UNDEFINED
    if (!idEstudianteSeguro || idEstudianteSeguro === '') {
      Alert.alert(
        "Error de Sesión", 
        "No se pudo recuperar tu identificador de estudiante de forma segura al cambiar de pantalla. Reingresa al Dashboard."
      );
      return;
    }

    if (!claseIdSeguro || claseIdSeguro === '') {
      Alert.alert("Error de Clase", "No se detectó el identificador de la clase activa.");
      return;
    }

    setEnviando(true);
    try {
      console.log(`[POST CENTRAL] Enviando -> Estudiante ID: ${idEstudianteSeguro}, Clase ID: ${claseIdSeguro}, Código: ${codigo}`);

       // ✅ CORRECTO (Conexión segura cifrada)
        const respuesta = await fetch('https://proyectocbtis-production.up.railway.app/api/verificar_codigo_2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          estudiante_id: Number(idEstudianteSeguro), // Conversión ultra limpia basada en el estado inmune
          clase_id: Number(claseIdSeguro),           
          codigo: codigo.trim()
        })
      });

      const textoRespuesta = await respuesta.text();
      
      let data;
      try {
        data = JSON.parse(textoRespuesta);
      } catch (e) {
        Alert.alert(
          "Error de Formato Servidor",
          `Código HTTP: ${respuesta.status}\n\nRespuesta cruda:\n${textoRespuesta.substring(0, 200)}`
        );
        setEnviando(false);
        return;
      }

      if (respuesta.ok && data.status === "success") {
        Alert.alert(
          "¡Asistencia Registrada!", 
          data.mensaje || "Tu asistencia ha sido guardada correctamente en la base de datos.", 
          [
            { 
              text: "Volver al Dashboard", 
              onPress: () => {
                // Evaluamos la mejor ruta de regreso de forma limpia
                if (router.canGoBack()) {
                  router.back(); // Regresa destruyendo esta vista de la pila
                } else {
                  router.replace({
                    pathname: '/(tabs)/alumno_dashboard',
                    params: { numControl: numControlSeguro, id: idEstudianteSeguro }
                  });
                }
              } 
            }
          ],
          { cancelable: false } // Impide que el alumno cierre la alerta tocando fuera, obligándolo a presionar el botón de retorno
        );
      } 
      // ─── MANEJO DE CÓDIGO INCORRECTO U OTROS ERRORES DE VALIDACIÓN (HTTP 400, 404, etc.) ───
      else {
        Alert.alert(
          "Código Incorrecto", 
          data.mensaje || "El pase de lista dinámico no coincide con el de la pantalla del profesor. Inténtalo de nuevo.",
          [{ text: "Intentar de nuevo", style: "default" }]
        );
      }

    } catch (error: any) {
      console.error("Error en petición 2fa:", error);
      Alert.alert(
        "Error de Conexión", 
        "No se pudo establecer conexión con el servidor. Verifica tu señal de internet."
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={[styles.container, { backgroundColor: bg }]}
    >
      <View style={[styles.card, { backgroundColor: card, borderColor: inputBorder }]}>
        <Text style={styles.icon}>🔐</Text>
        <Text style={[styles.title, { color: text }]}>Validación de Presencia</Text>
        <Text style={[styles.subtitle, { color: textMuted }]}>
          Hola, <Text style={{ fontWeight: '700' }}>{nombreAlumnoSeguro}</Text>. Introduce el código de pase de lista dinámico que se muestra en la pantalla del profesor.
        </Text>

        <TextInput
          style={[styles.input, { color: text, borderColor: inputBorder, backgroundColor: bg }]}
          placeholder="0000"
          placeholderTextColor={isDark ? '#4A3A3E' : '#B0A8A0'}
          maxLength={4}
          autoCapitalize="characters"
          keyboardType="number-pad"
          value={codigo}
          onChangeText={setCodigo}
          editable={!enviando}
        />

        <TouchableOpacity 
          style={[styles.btnEnviar, { backgroundColor: accent }]}
          onPress={manejarEnvioCodigo}
          disabled={enviando}
          activeOpacity={0.8}
        >
          {enviando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.btnTexto}>REGISTRAR ASISTENCIA</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.btnCancelar}
          onPress={() => router.back()}
          disabled={enviando}
        >
          <Text style={[styles.btnCancelarTexto, { color: textMuted }]}>CANCELAR</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24 },
  card: { padding: 24, borderRadius: 20, borderWidth: 1, alignItems: 'center', gap: 16 },
  icon: { fontSize: 40, marginBottom: 8 },
  title: { fontSize: 20, fontWeight: '900', fontStyle: 'italic', textAlign: 'center' },
  subtitle: { fontSize: 13, textAlign: 'center', lineHeight: 20, paddingHorizontal: 10 },
  input: { width: '100%', height: 55, borderWidth: 1.5, borderRadius: 12, fontSize: 22, fontWeight: '700', textAlign: 'center', letterSpacing: 6, marginTop: 10 },
  btnEnviar: { width: '100%', height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  btnTexto: { color: '#FFFFFF', fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  btnCancelar: { marginTop: 8, padding: 10 },
  btnCancelarTexto: { fontSize: 11, fontWeight: '700', letterSpacing: 1 }
});