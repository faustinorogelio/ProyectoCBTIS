import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  useColorScheme, ActivityIndicator, KeyboardAvoidingView, Platform, Modal, Animated
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

type PopupTipo = 'exito' | 'error' | null;

interface PopupConfig {
  tipo: PopupTipo;
  titulo: string;
  mensaje: string;
}

const POPUP_COLORES = {
  exito: { bg: '#0d2e1a', border: '#4caf7d', icon: '✅', titulo: '#4caf7d', barra: '#4caf7d' },
  error: { bg: '#2e0d0d', border: '#e05555', icon: '❌', titulo: '#e05555', barra: '#e05555' },
};

export default function CodigoAsistencia() {
  const scheme = useColorScheme();
  const params = useLocalSearchParams();
  const router = useRouter();

  // Estados del formulario
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Estados de control para el Popup personalizado
  const [popup, setPopup] = useState<PopupConfig | null>(null);
  const barraAnim = useRef(new Animated.Value(1)).current;
  const tiempoRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Estados persistentes contra re-renders
  const [idEstudianteSeguro, setIdEstudianteSeguro] = useState<string>('');
  const [claseIdSeguro, setClaseIdSeguro] = useState<string>('');
  const [nombreAlumnoSeguro, setNombreAlumnoSeguro] = useState<string>('');
  const [numControlSeguro, setNumControlSeguro] = useState<string>('');

  // Captura inicial de parámetros
  useEffect(() => {
    const idDetectado = params.estudiante_id || (params as any).id;
    if (idDetectado && String(idDetectado) !== 'undefined' && String(idDetectado) !== 'NaN') {
      setIdEstudianteSeguro(String(idDetectado));
    }
    if (params.clase_id) setClaseIdSeguro(String(params.clase_id));
    if (params.nombre_alumno) setNombreAlumnoSeguro(String(params.nombre_alumno));
    if (params.numControl) setNumControlSeguro(String(params.numControl));
  }, [params]);

  // Limpieza de temporizadores al desmontar
  useEffect(() => {
    return () => { if (tiempoRef.current) clearTimeout(tiempoRef.current); };
  }, []);

  // Función para disparar el Popup estilizado
  const mostrarNotificacionUI = (tipo: PopupTipo, titulo: string, mensaje: string, alCerrar?: () => void) => {
    setPopup({ tipo, titulo, mensaje });
    
    // Animación de la barra de progreso (3 segundos)
    barraAnim.setValue(1);
    Animated.timing(barraAnim, {
      toValue: 0,
      duration: 3000,
      useNativeDriver: false,
    }).start();

    if (tiempoRef.current) clearTimeout(tiempoRef.current);
    
    tiempoRef.current = setTimeout(() => {
      setPopup(null);
      if (alCerrar) alCerrar();
    }, 3000);
  };

  // Paleta de colores coordinada con tu Dashboard
  const isDark = scheme === 'dark';
  const bg = isDark ? '#121212' : '#FDFCFB';
  const card = isDark ? '#1E1014' : '#FFFFFF';
  const text = isDark ? '#E0E0E0' : '#2D2D2D';
  const textMuted = isDark ? '#C292A1' : '#6B6B6B';
  const accent = isDark ? '#8C1C39' : '#69152B';
  const inputBorder = isDark ? '#2A1A1E' : '#E8E4E0';

  const manejarEnvioCodigo = async () => {
    if (!codigo.trim() || codigo.trim().length !== 4) {
      mostrarNotificacionUI('error', 'Código incompleto', 'Ingresa los 4 dígitos del código.');
      return;
    }

    if (!idEstudianteSeguro) {
      mostrarNotificacionUI('error', 'Sesión inválida', 'No se detectó tu ID de estudiante.');
      return;
    }

    setEnviando(true);
    try {
      const respuesta = await fetch('https://proyectocbtis-production.up.railway.app/api/verificar_codigo_2fa/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          estudiante_id: Number(idEstudianteSeguro),
          clase_id: Number(claseIdSeguro),           
          codigo: codigo.trim()
        })
      });

      const textoRespuesta = await respuesta.text();
      let data;
      try { data = JSON.parse(textoRespuesta); } catch (e) { data = {}; }

      if (respuesta.status === 200) {
        // Redirección suave al Dashboard tras terminar la animación del popup exitoso
        mostrarNotificacionUI(
          'exito', 
          '¡Asistencia Registrada!', 
          data.mensaje || 'Tu asistencia ha sido guardada.',
          () => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace({
                pathname: '/(tabs)/alumno_dashboard',
                params: { numControl: numControlSeguro, id: idEstudianteSeguro }
              });
            }
          }
        );
      } else {
        mostrarNotificacionUI(
          'error', 
          'Código Incorrecto', 
          data.mensaje || 'El código no coincide con la pantalla del profesor.'
        );
      }
    } catch (error) {
      mostrarNotificacionUI('error', 'Error de red', 'No se pudo conectar con el servidor central.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={[styles.container, { backgroundColor: bg }]}
    >
      {/* ── POPUP FLOTANTE DINÁMICO E INTEGRADO EN LA UI ── */}
      {popup && popup.tipo && (
        <Modal transparent animationType="fade" visible={!!popup}>
          <View style={styles.popupOverlay}>
            <View style={[styles.popupBox, {
              backgroundColor: POPUP_COLORES[popup.tipo].bg,
              borderColor:     POPUP_COLORES[popup.tipo].border,
            }]}>
              <Animated.View style={[styles.popupBarra, {
                backgroundColor: POPUP_COLORES[popup.tipo].barra,
                width: barraAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
              }]} />
              <View style={styles.popupContent}>
                <Text style={styles.popupIcono}>{POPUP_COLORES[popup.tipo].icon}</Text>
                <View style={styles.popupTextos}>
                  <Text style={[styles.popupTitulo, { color: POPUP_COLORES[popup.tipo].titulo }]}>
                    {popup.titulo}
                  </Text>
                  <Text style={styles.popupMensaje}>{popup.mensaje}</Text>
                </View>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* ── CARD PRINCIPAL DEL FORMULARIO ── */}
      <View style={[styles.card, { backgroundColor: card, borderColor: inputBorder }]}>
        <Text style={styles.icon}>🔐</Text>
        <Text style={[styles.title, { color: text }]}>Validación de Presencia</Text>
        <Text style={[styles.subtitle, { color: textMuted }]}>
          Hola, <Text style={{ fontWeight: '700' }}>{nombreAlumnoSeguro || 'Estudiante'}</Text>. Introduce el código dinámico de 4 dígitos.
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
  input: { width: '100%', height: 55, borderWidth: 1.5, borderRadius: 12, fontSize: 24, fontWeight: '700', textAlign: 'center', letterSpacing: 6, marginTop: 10 },
  btnEnviar: { width: '100%', paddingVertical: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  btnTexto: { color: '#FFFFFF', fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  btnCancelar: { width: '100%', paddingVertical: 12, alignItems: 'center', marginTop: 4 },
  btnCancelarTexto: { fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  
  // Estilos del Popup Integrado
  popupOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end', padding: 16, paddingBottom: 40 },
  popupBox: { borderRadius: 16, borderWidth: 1.5, overflow: 'hidden' },
  popupBarra: { height: 4 },
  popupContent: { flexDirection: 'row', alignItems: 'flex-start', padding: 18, gap: 14 },
  popupIcono: { fontSize: 26, marginTop: 2 },
  popupTextos: { flex: 1 },
  popupTitulo: { fontSize: 15, fontWeight: '800', marginBottom: 4 },
  popupMensaje: { color: '#E0E0E0', fontSize: 13, lineHeight: 18 }
});