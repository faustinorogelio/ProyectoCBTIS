import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  useColorScheme, ActivityIndicator, KeyboardAvoidingView, Platform, Modal, Animated
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

// ── TYPES Y CONFIGURACIÓN PARA EL POPUP PERSONALIZADO ──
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

  // Estados locales para el formulario
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Estados de control para el Popup de la UI
  const [popup, setPopup] = useState<PopupConfig | null>(null);
  const barraAnim = useRef(new Animated.Value(1)).current;
  const tiempoRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 🛡️ ESTADOS PERSISTENTES DE RENDERIZADO
  const [idEstudianteSeguro, setIdEstudianteSeguro] = useState<string>('');
  const [claseIdSeguro, setClaseIdSeguro] = useState<string>('');
  const [nombreAlumnoSeguro, setNombreAlumnoSeguro] = useState<string>('');
  const [numControlSeguro, setNumControlSeguro] = useState<string>('');

  // 🔎 EFECTO CAPTURADOR CENTRAL
  useEffect(() => {
    const idDetectado = params.estudiante_id || (params as any).id;
    if (idDetectado && String(idDetectado) !== 'undefined' && String(idDetectado) !== 'NaN') {
      setIdEstudianteSeguro(String(idDetectado));
    }

    if (params.clase_id) setClaseIdSeguro(String(params.clase_id));
    if (params.nombre_alumno) setNombreAlumnoSeguro(String(params.nombre_alumno));
    if (params.numControl) setNumControlSeguro(String(params.numControl));
  }, [params]);

  // Limpieza del temporizador si el componente se desmonta antes
  useEffect(() => {
    return () => { if (tiempoRef.current) clearTimeout(tiempoRef.current); };
  }, []);

  // ── FUNCIÓN DISPARADORA DEL POPUP ESTILIZADO ──
  const mostrarNotificacionUI = (tipo: PopupTipo, titulo: string, mensaje: string, alCerrar?: () => void) => {
    setPopup({ tipo, titulo, mensaje });
    
    // Animación de llenado/vaciado de la barra (3 segundos)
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
      mostrarNotificacionUI("error", "Código Inválido", "Por favor ingresa los 4 dígitos exactos del código.");
      return;
    }

    if (!idEstudianteSeguro || idEstudianteSeguro === '') {
      mostrarNotificacionUI("error", "Error de Sesión", "No se recuperó tu ID de forma segura. Reingresa al Dashboard.");
      return;
    }

    if (!claseIdSeguro || claseIdSeguro === '') {
      mostrarNotificacionUI("error", "Error de Clase", "No se detectó el identificador de la clase activa.");
      return;
    }

    setEnviando(true);
    try {
      // Petición segura con '/' final para mitigar redireccionamientos y bugs de contenido mixto
      const respuesta = await fetch('https://proyectocbtis-production.up.railway.app/api/verificar_codigo_2fa/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          estudiante_id: Number(idEstudianteSeguro), 
          clase_id: Number(claseIdSeguro),           
          codigo: codigo.trim()
        })
      });

      console.log(`[DEBUG API] Código de estado HTTP recibido: ${respuesta.status}`);
      const textoRespuesta = await respuesta.text();
      
      let data;
      try { data = JSON.parse(textoRespuesta); } catch (e) { data = {}; }

      // ─── NUEVA VALIDACIÓN DIRECTA POR CÓDIGO HTTP SIN ALERTAS NATIVAS ───
      if (respuesta.status === 200) {
        console.log("[DEBUG FLUJO] Entró con éxito al bloque HTTP 200");
        
        mostrarNotificacionUI(
          "exito",
          "¡Asistencia Registrada!",
          data.mensaje || "Tu asistencia ha sido guardada correctamente.",
          () => {
            // El callback se ejecuta automáticamente tras terminar la animación del Popup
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
      } 
      else {
        console.log(`[DEBUG FLUJO] Entró al bloque de error. Código: ${respuesta.status}`);
        mostrarNotificacionUI(
          "error",
          "Código Incorrecto",
          data.mensaje || "El código es incorrecto o la sesión expiró."
        );
      }
    } catch (error: any) {
      console.error("Error en petición 2fa:", error);
      mostrarNotificacionUI("error", "Error de Conexión", "No se pudo establecer comunicación con el servidor.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={[styles.container, { backgroundColor: bg }]}
    >
      {/* ── MODAL POPUP INTEGRADO COMPLETAMENTE EN LA UI ── */}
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

      {/* ── VISTA PRINCIPAL DEL FORMULARIO ── */}
      <View style={[styles.card, { backgroundColor: card, borderColor: inputBorder }]}>
        <Text style={styles.icon}>🔐</Text>
        <Text style={[styles.title, { color: text }]}>Validación de Presencia</Text>
        <Text style={[styles.subtitle, { color: textMuted }]}>
          Hola, <Text style={{ fontWeight: '700' }}>{nombreAlumnoSeguro || 'Estudiante'}</Text>. Introduce el código de pase de lista dinámico que se muestra en la pantalla del profesor.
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
  btnCancelarTexto: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },

  // Estilos del Popup Flotante de UI
  popupOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end', padding: 16, paddingBottom: 40 },
  popupBox: { borderRadius: 16, borderWidth: 1.5, overflow: 'hidden' },
  popupBarra: { height: 4 },
  popupContent: { flexDirection: 'row', alignItems: 'flex-start', padding: 18, gap: 14 },
  popupIcono: { fontSize: 26, marginTop: 2 },
  popupTextos: { flex: 1 },
  popupTitulo: { fontSize: 15, fontWeight: '800', marginBottom: 4 },
  popupMensaje: { color: '#E0E0E0', fontSize: 13, lineHeight: 18 }
});