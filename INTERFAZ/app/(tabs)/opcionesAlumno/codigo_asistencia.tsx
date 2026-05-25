// ============================================================
// app/opcionesAlumno/codigo_asistencia.tsx
// ============================================================
import React, { useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  useColorScheme, ActivityIndicator, Alert, KeyboardAvoidingView, Platform
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function CodigoAsistencia() {
  const scheme = useColorScheme();
  const params = useLocalSearchParams();
  const router = useRouter();

  // Estados
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Parámetros recibidos del Dashboard
  const estudianteId = params.estudiante_id;
  const claseId = params.clase_id;
  const nombreAlumno = params.nombre_alumno;
  const numControl = params.numControl;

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
  console.log(estudianteId)
  console.log("Hola")
  // Validación de seguridad para impedir el envío si las variables de sesión se perdieron
  if (!estudianteId || String(estudianteId) === 'NaN' || String(estudianteId) === 'undefined') {
    Alert.alert("Error de Sesión", "No se pudo recuperar tu identificador de estudiante. Reingresa al Dashboard.");
    return;
  }

  if (!claseId || String(claseId) === 'NaN' || String(claseId) === 'undefined') {
    Alert.alert("Error de Clase", "No se detectó el identificador de la clase.");
    return;
  }

  setEnviando(true);
  try {
    const respuesta = await fetch('https://proyectocbtis-production.up.railway.app/api/verificar_codigo_2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        // Convertimos de forma segura garantizando que sea un número válido
        estudiante_id: Number(estudianteId), 
        clase_id: Number(claseId),           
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

    if (respuesta.ok || data.status === "success") {
      Alert.alert("¡Éxito!", data.mensaje || "Asistencia registrada correctamente.", [
        { 
          text: "Volver al Inicio", 
          onPress: () => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace({
                pathname: '/(tabs)/alumno_dashboard',
                params: { numControl: numControl, id: estudianteId } // Mandamos tanto numControl como id
              });
            }
          } 
        }
      ]);
    } else {
      Alert.alert(
        "Validación Fallida", 
        data.mensaje || `El servidor rechazó la solicitud con código ${respuesta.status}`,
        [{ text: "Intentar de nuevo", style: "default" }]
      );
    }
  } catch (error: any) {
    console.error("Error en petición 2fa:", error);
    Alert.alert(
      "Error de Red / Conexión", 
      error.message || "No se pudo establecer conexión con el servidor central de Railway."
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
          Hola, <Text style={{ fontWeight: '700' }}>{nombreAlumno}{estudianteId}</Text> Introduce el código de pase de lista dinámico que se muestra en la pantalla del profesor.
        </Text>

        <TextInput
          style={[styles.input, { color: text, borderColor: inputBorder, backgroundColor: bg }]}
          placeholder="0000"
          placeholderTextColor={isDark ? '#4A3A3E' : '#B0A8A0'}
          maxLength={4} // CORRECCIÓN: Limitado a 4 caracteres estrictos para evitar errores de tipeo fuera de rango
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