// ============================================================
// app/(tabs)/dashboard_alumno.tsx 
// ============================================================
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, Image, StyleSheet,
  TouchableOpacity, ScrollView, useColorScheme,
  ActivityIndicator, Animated, Modal
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import HamburgerAlumno from '../../components/HamburgerAlumno';

// ─── MODO CLARO ────────────────────────────────────────────────────
const light = {
  bg:              '#FDFCFB',
  card:            '#FFFFFF',
  cardBorder:      '#E8E4E0',
  accent:          '#69152B',
  accentBorder:    'rgba(105,21,43,0.3)',
  accentCircle:    'rgba(105,21,43,0.06)',
  text:            '#2D2D2D',
  textMuted:       '#6B6B6B',
  textSub:         '#2D2D2D',
  divider:         '#E8E4E0',
  pillGrupoBg:     '#F5E8EB',
  pillGrupoBorder: '#69152B',
  pillGrupoText:   '#69152B',
  pillCtrlBg:      '#F0EDEB',
  pillCtrlBorder:  '#D4C8C0',
  pillCtrlText:    '#6B6B6B',
  chip:            'rgba(46,125,50,0.1)',
  chipBorder:      'rgba(46,125,50,0.3)',
  chipText:        '#2E7D32',
  badge:           '#2E7D32',
  logoutBorder:    '#E8E4E0',
  logoutText:      '#B0A8A0',
  heroLine:        '#69152B',
  noticeRedBg:     'rgba(176,40,40,0.05)',
  noticeRedText:   '#B02828',
  noticeBlueBg:    'rgba(40,116,176,0.05)',
  noticeBlueText:  '#2874B0',
};

// ─── MODO OSCURO ────────────────────────────────────────────────────
const dark = {
  bg:              '#121212',
  card:            '#1E1014',
  cardBorder:      '#2A1A1E',
  accent:          '#8C1C39',
  accentBorder:    'rgba(140,28,57,0.4)',
  accentCircle:    'rgba(140,28,57,0.06)',
  text:            '#E0E0E0',
  textMuted:       '#C292A1',
  textSub:         '#E0E0E0',
  divider:         '#2A1A1E',
  pillGrupoBg:     '#2A1014',
  pillGrupoBorder: '#8C1C39',
  pillGrupoText:   '#CF6679',
  pillCtrlBg:      '#1E1014',
  pillCtrlBorder:  '#2A1A1E',
  pillCtrlText:    '#C292A1',
  chip:            'rgba(46,125,50,0.1)',
  chipBorder:      'rgba(46,125,50,0.3)',
  chipText:        '#4caf7d',
  badge:           '#4caf7d',
  logoutBorder:    '#2A1A1E',
  logoutText:      '#4A3A3E',
  heroLine:        '#8C1C39',
  noticeRedBg:     'rgba(239,102,119,0.08)',
  noticeRedText:   '#CF6679',
  noticeBlueBg:    'rgba(52,152,219,0.08)',
  noticeBlueText:  '#3498db',
};

type PopupTipo = 'exito' | 'aviso' | 'error' | null;

interface PopupConfig {
  tipo:     PopupTipo;
  titulo:   string;
  mensaje:  string;
  segundos: number;
}

const POPUP_COLORES = {
  exito: { bg: '#0d2e1a', border: '#4caf7d', icon: '✅', titulo: '#4caf7d', barra: '#4caf7d' },
  aviso: { bg: '#2e200d', border: '#f0b429', icon: '⚠️', titulo: '#f0b429', barra: '#f0b429' },
  error: { bg: '#2e0d0d', border: '#e05555', icon: '❌', titulo: '#e05555', barra: '#e05555' },
};

export default function DashboardAlumno() {
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;

  const [hasMounted, setHasMounted]   = useState(false);
  const [fotoError, setFotoError]     = useState(false);
  const [mostrarNotificaciones, setMostrarNotificaciones] = useState(false);
  const [loadingNotif, setLoadingNotif]   = useState(false);
  const [cargandoAsistencia, setCargandoAsistencia] = useState(false);

  const [popup, setPopup]         = useState<PopupConfig | null>(null);
  const [cuenta, setCuenta]       = useState(10);
  const barraAnim                 = useRef(new Animated.Value(1)).current;
  const cuentaRef                 = useRef<ReturnType<typeof setInterval> | null>(null);

  const params  = useLocalSearchParams();
  const router  = useRouter();

  // Mapeo seguro de parámetros de navegación
  const numControl   = Array.isArray(params.numControl)   ? params.numControl[0]   : params.numControl;
  const estudianteId = Array.isArray(params.estudiante_id) ? params.estudiante_id[0] : params.estudiante_id;
  const nombre           = (Array.isArray(params.nombre)           ? params.nombre[0]           : params.nombre)           || '';
  const apellido_paterno = (Array.isArray(params.apellido_paterno) ? params.apellido_paterno[0] : params.apellido_paterno) || (Array.isArray(params.ap_pat) ? params.ap_pat[0] : params.ap_pat) || '';
  const apellido_materno = (Array.isArray(params.apellido_materno) ? params.apellido_materno[0] : params.apellido_materno) || (Array.isArray(params.ap_mat) ? params.ap_mat[0] : params.ap_mat) || '';
  const grupo       = Array.isArray(params.grupo)       ? params.grupo[0]       : params.grupo;
  const aula        = Array.isArray(params.aula)        ? params.turno[0]       : params.aula;
  const sampleTurno = Array.isArray(params.turno)       ? params.turno[0]       : params.turno;
  const especialidad = Array.isArray(params.especialidad) ? params.especialidad[0] : params.especialidad;
  const nombreCompleto = `${nombre} ${apellido_paterno} ${apellido_materno}`.trim();
  const inicial = nombre ? nombre.charAt(0).toUpperCase() : '?';

  const valorRecibido = Array.isArray(params.enLaEscuela) ? params.enLaEscuela[0] : params.enLaEscuela;
  const [enLaEscuela, setEnLaEscuela] = useState(String(valorRecibido) === "1");
  const [notificaciones, setNotificaciones] = useState<any[]>([]);
  const [noLeidasCount, setNoLeidasCount]   = useState(0);

  const mostrarPopup = (tipo: PopupTipo, titulo: string, mensaje: string) => {
    setPopup({ tipo, titulo, mensaje, segundos: 10 });
    setCuenta(10);

    barraAnim.setValue(1);
    Animated.timing(barraAnim, {
      toValue: 0,
      duration: 10000,
      useNativeDriver: false,
    }).start();

    if (cuentaRef.current) clearInterval(cuentaRef.current);
    cuentaRef.current = setInterval(() => {
      setCuenta(prev => {
        if (prev <= 1) {
          clearInterval(cuentaRef.current!);
          setPopup(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const cerrarPopup = () => {
    if (cuentaRef.current) clearInterval(cuentaRef.current);
    barraAnim.stopAnimation();
    setPopup(null);
  };

  useEffect(() => {
    return () => { if (cuentaRef.current) clearInterval(cuentaRef.current); };
  }, []);

  const obtenerHistorialNotificaciones = async () => {
    if (!numControl) return;
    try {
      const res = await fetch(`https://proyectocbtis-production.up.railway.app/api/notificaciones/${numControl}?t=${Date.now()}`);
      if (res.ok) {
        const data = await res.json();
        setNotificaciones(data);
        setNoLeidasCount(data.filter((n: any) => !n.leido).length);
      }
    } catch (e) { console.error("Error notificaciones:", e); }
  };

  const manejarToggleNotificaciones = async () => {
    const nuevoEstado = !mostrarNotificaciones;
    setMostrarNotificaciones(nuevoEstado);
    if (nuevoEstado && numControl) {
      setLoadingNotif(true);
      await obtenerHistorialNotificaciones();
      setLoadingNotif(false);
      if (noLeidasCount > 0) {
        try {
          await fetch(`https://proyectocbtis-production.up.railway.app/api/notificaciones/${numControl}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }
          });
          setNoLeidasCount(0);
        } catch (e) { console.error("Error marcar leídas:", e); }
      }
    }
  };

  // ── CORRECCIÓN CRÍTICA DE REGISTRO Y MAPEO DE VARIABLES ──
  const manejarRegistroAsistenciaManual = async () => {
    if (!numControl) {
      mostrarPopup('error', 'Sin identificación', 'No se detectó el número de control del alumno.');
      return;
    }
    setCargandoAsistencia(true);
    try {
      const respuesta = await fetch(
        `https://proyectocbtis-production.up.railway.app/api/alumno/verificar_clase_activa/${numControl}`
      );
      const data = await respuesta.json();

      if (respuesta.ok && data.status === "success") {
        // 1. Mostramos popup informativo de que hay una sesión disponible
        mostrarPopup('exito', 'Clase Detectada', `Se encontró sesión activa para ${data.nombre_clase || 'tu materia'}. Redirigiendo...`);
        
        // 2. Redirección limpia pasando las variables locales seguras del Dashboard
        setTimeout(() => {
          router.push({
            pathname: '/opcionesAlumno/codigo_asistencia' as any,
            params: {
              estudiante_id: estudianteId || data.estudiante_id, // Si el login no lo mandó, lo tomamos del fallback del backend
              clase_id:      data.clase_id,                      // El ID que retornó el validador de clase activa
              nombre_alumno: nombreCompleto,                     // Evita el espacio en blanco "Hola, ." usando el string real
              numControl:    numControl,                         // Pasamos el número de control limpio
            }
          });
        }, 1200);

      } else if (respuesta.status === 404 || data.status === "sin_clase") {
        mostrarPopup(
          'aviso',
          'No hay clase activa',
          'Debes estar en horario escolar de clase para registrar asistencia. Si tu profesor ya inició pase de lista, reintenta.'
        );
      } else {
        mostrarPopup('aviso', 'Aviso', data.mensaje || 'No se pudo verificar ninguna clase activa en este momento.');
      }
    } catch (e) {
      console.error("Error al verificar clase activa:", e);
      mostrarPopup('error', 'Error de conexión', 'No se pudo conectar con el servidor. Verifica tu internet e intenta de nuevo.');
    } finally {
      setCargandoAsistencia(false);
    }
  };

  useEffect(() => {
    const consultarEstadoSimple = async () => {
      if (!numControl) return;
      try {
        const res = await fetch(`https://proyectocbtis-production.up.railway.app/api/alumno/estado/${numControl}?t=${Date.now()}`);
        const data = await res.json();
        if (res.ok) setEnLaEscuela(String(data.enLaEscuela) === "1");
      } catch (e) { console.error("Error polling estado:", e); }
    };

    consultarEstadoSimple();
    obtenerHistorialNotificaciones();
    const intervalo = setInterval(() => {
      consultarEstadoSimple();
      obtenerHistorialNotificaciones();
    }, 10000);
    setHasMounted(true);
    return () => clearInterval(intervalo);
  }, [numControl]);

  if (!hasMounted) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  return (
    <HamburgerAlumno
      nombre={nombre}
      nombreCompleto={nombreCompleto}
      numControl={numControl ?? ''}
      grupo={grupo ?? ''}
      params={{
        ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])),
        especialidad:    especialidad ?? '',
        aula:            aula ?? '',
        nombre,
        apellido_paterno,
        apellido_materno,
        numControl:      numControl ?? '',
        grupo:           grupo ?? '',
        estudiante_id:   estudianteId ?? '',
      }}
    >
      {/* ── POPUP FLOTANTE ── */}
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

              <View style={styles.popupFooter}>
                <Text style={[styles.popupCuenta, { color: POPUP_COLORES[popup.tipo].titulo }]}>
                  Se cierra en {cuenta}s
                </Text>
                <TouchableOpacity onPress={cerrarPopup} style={[styles.popupCerrar, { borderColor: POPUP_COLORES[popup.tipo].border }]}>
                  <Text style={{ color: POPUP_COLORES[popup.tipo].titulo, fontSize: 12, fontWeight: '700' }}>Cerrar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>

        {/* ══ HERO CARD ══ */}
        <View style={[styles.heroCard, { backgroundColor: C.card, borderColor: C.cardBorder }]}>
          <View style={[styles.heroLine, { backgroundColor: C.heroLine }]} />
          <View style={[styles.heroCircle1, { backgroundColor: C.accentCircle }]} />
          <View style={[styles.heroCircle2, { backgroundColor: C.accentCircle }]} />

          <View style={styles.heroTop}>
            <View style={styles.avatarWrap}>
              {!fotoError ? (
                <Image
                  source={{ uri: `https://proyectocbtis-production.up.railway.app/api/get_foto/${numControl}`, cache: 'reload' }}
                  style={styles.avatarPhoto}
                  key={numControl}
                  onError={() => setFotoError(true)}
                />
              ) : (
                <View style={[styles.avatar, { backgroundColor: C.accent }]}>
                  <Text style={styles.avatarLetter}>{inicial}</Text>
                </View>
              )}
              {enLaEscuela && <View style={[styles.avatarStatus, { backgroundColor: C.badge }]} />}
            </View>

            <View style={styles.heroText}>
              <Text style={[styles.heroTag, { color: C.textMuted }]}>Estudiante · CBTis 149</Text>
              <Text style={[styles.heroName, { color: C.text }]}>{nombreCompleto}</Text>
              <View style={styles.pillsRow}>
                <View style={[styles.pillGrupo, { backgroundColor: C.pillGrupoBg, borderColor: C.pillGrupoBorder }]}>
                  <Text style={[styles.pillGrupoText, { color: C.pillGrupoText }]}>Grupo {grupo}</Text>
                </View>
                <View style={[styles.pillCtrl, { backgroundColor: C.pillCtrlBg, borderColor: C.pillCtrlBorder }]}>
                  <Text style={[styles.pillCtrlText, { color: C.pillCtrlText }]}>No. {numControl}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={[styles.heroStatsDivider, { backgroundColor: C.divider }]} />

          <View style={styles.heroStats}>
            <View style={styles.hStat}>
              <Text style={[styles.hStatNum, { color: C.text }]} numberOfLines={1}>{especialidad ?? '—'}</Text>
              <Text style={[styles.hStatLabel, { color: C.textMuted }]}>Especialidad</Text>
            </View>
            <View style={[styles.hStatSep, { backgroundColor: C.divider }]} />
            <View style={styles.hStat}>
              <Text style={[styles.hStatNum, { color: C.text }]}>{grupo ?? '—'}</Text>
              <Text style={[styles.hStatLabel, { color: C.textMuted }]}>Grupo</Text>
            </View>
            <View style={[styles.hStatSep, { backgroundColor: C.divider }]} />
            <View style={styles.hStat}>
              <Text style={[styles.hStatNum, { color: C.text }]}>{aula ?? sampleTurno ?? 'N/A'}</Text>
              <Text style={[styles.hStatLabel, { color: C.textMuted }]}>Aula</Text>
            </View>
          </View>
        </View>

        {/* ══ BOTÓN DE REGISTRO ══ */}
        <TouchableOpacity
          style={[styles.botonAsistencia, { backgroundColor: C.accent }]}
          onPress={manejarRegistroAsistenciaManual}
          disabled={cargandoAsistencia}
          activeOpacity={0.8}
        >
          {cargandoAsistencia ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.textoBotonAsistencia}>REGISTRAR ASISTENCIA A CLASE</Text>
          )}
        </TouchableOpacity>

        {/* ══ NOTIFICACIONES ══ */}
        <TouchableOpacity
          style={[styles.notificationToggleBtn, { backgroundColor: C.card, borderColor: C.cardBorder }]}
          onPress={manejarToggleNotificaciones}
          activeOpacity={0.8}
        >
          <Text style={[styles.notificationToggleText, { color: C.text }]}>
            {mostrarNotificaciones ? "⚠️ OCULTAR NOTIFICACIONES ▲" : "🔔 HISTORIAL DE NOTIFICACIONES ▼"}
          </Text>
          {noLeidasCount > 0 && !mostrarNotificaciones && (
            <View style={[styles.notificationBadgeCount, { backgroundColor: C.accent }]}>
              <Text style={styles.notificationBadgeText}>{noLeidasCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        {mostrarNotificaciones && (
          <View style={styles.noticesSection}>
            <Text style={[styles.noticesTitle, { color: C.textMuted }]}>Registros Recientes del Plantel</Text>
            {loadingNotif ? (
              <ActivityIndicator size="small" color={C.accent} style={{ marginVertical: 10 }} />
            ) : notificaciones.length === 0 ? (
              <Text style={[styles.emptyNotifText, { color: C.textMuted }]}>
                No se encontraron registros de asistencias o accesos en tu historial.
              </Text>
            ) : (
              notificaciones.map((item) => {
                const esSalida     = String(item.titulo).toLowerCase().includes('salida');
                const cardBg       = esSalida ? C.noticeRedBg    : C.noticeBlueBg;
                const accentColor  = esSalida ? C.noticeRedText  : C.noticeBlueText;
                return (
                  <View key={item.notificacion_id} style={[styles.noticeCard, { backgroundColor: cardBg, borderColor: C.cardBorder }]}>
                    <View style={[styles.noticeAccent, { backgroundColor: accentColor }]} />
                    <View style={[styles.noticeIcon, { backgroundColor: C.card }]}>
                      <Text style={styles.noticeEmoji}>{esSalida ? '🚪' : '✅'}</Text>
                    </View>
                    <View style={styles.noticeBody}>
                      <Text style={[styles.noticeLabel, { color: accentColor }]}>{item.titulo}</Text>
                      <Text style={[styles.noticeText,  { color: C.text }]}>{item.cuerpo}</Text>
                      <Text style={[styles.noticeTime,  { color: C.textMuted }]}>🕒 {item.fecha}</Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        {/* ══ CERRAR SESIÓN ══ */}
        <TouchableOpacity
          style={[styles.logoutButton, { borderColor: C.logoutBorder }]}
          onPress={() => router.replace('/')}
        >
          <Text style={[styles.logoutText, { color: C.logoutText }]}>CERRAR SESIÓN</Text>
        </TouchableOpacity>

      </ScrollView>
    </HamburgerAlumno>
  );
}

const styles = StyleSheet.create({
  container:    { padding: 16, gap: 16, paddingBottom: 40 },
  heroCard:     { width: '100%', borderRadius: 20, padding: 18, borderWidth: 1, overflow: 'hidden', position: 'relative' },
  heroLine:     { position: 'absolute', top: 0, left: 0, right: 0, height: 3, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  heroCircle1:  { position: 'absolute', top: -30, right: -30, width: 120, height: 120, borderRadius: 60 },
  heroCircle2:  { position: 'absolute', bottom: -20, left: -20, width: 80, height: 80, borderRadius: 40 },
  heroTop:      { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 8 },
  avatarWrap:   { position: 'relative' },
  avatarPhoto:  { width: 62, height: 62, borderRadius: 31, borderWidth: 2 },
  avatar:       { width: 62, height: 62, borderRadius: 31, justifyContent: 'center', alignItems: 'center' },
  avatarLetter: { fontSize: 26, fontWeight: '900', color: '#fff', fontStyle: 'italic' },
  avatarStatus: { position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#fff' },
  heroText:     { flex: 1 },
  heroTag:      { fontSize: 10, letterSpacing: 1, marginBottom: 4 },
  heroName:     { fontSize: 16, fontWeight: '900', fontStyle: 'italic', marginBottom: 10 },
  pillsRow:     { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  pillGrupo:    { borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  pillGrupoText:{ fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  pillCtrl:     { borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  pillCtrlText: { fontSize: 9, letterSpacing: 1 },
  heroStatsDivider: { width: '100%', height: 1, marginVertical: 14 },
  heroStats:    { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  hStat:        { flex: 1, alignItems: 'center' },
  hStatNum:     { fontSize: 14, fontWeight: '900', fontStyle: 'italic', textAlign: 'center' },
  hStatLabel:   { fontSize: 8, letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 3 },
  hStatSep:     { width: 1, height: 30 },

  botonAsistencia: {
    width: '100%', paddingVertical: 16, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', marginTop: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 4, elevation: 3,
  },
  textoBotonAsistencia: { color: '#FFFFFF', fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },

  logoutButton: { width: '100%', paddingVertical: 14, borderWidth: 1, borderRadius: 10, alignItems: 'center', marginTop: 4 },
  logoutText:   { fontSize: 10, letterSpacing: 3, textTransform: 'uppercase' },

  notificationToggleBtn: {
    width: '100%', paddingVertical: 15, borderRadius: 12, borderWidth: 1.5,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 4,
  },
  notificationToggleText:  { fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  notificationBadgeCount:  { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  notificationBadgeText:   { color: '#FFF', fontSize: 10, fontWeight: '900' },

  noticesSection: { width: '100%', gap: 12, marginTop: 4 },
  noticesTitle:   { fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 2, paddingLeft: 4, fontWeight: '700' },
  noticeCard:     { width: '100%', borderRadius: 12, padding: 14, borderWidth: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 12, position: 'relative', overflow: 'hidden' },
  noticeAccent:   { position: 'absolute', top: 0, left: 0, bottom: 0, width: 4 },
  noticeIcon:     { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', flexShrink: 0, borderWidth: 1, borderColor: 'rgba(0,0,0,0.05)' },
  noticeEmoji:    { fontSize: 16 },
  noticeBody:     { flex: 1 },
  noticeLabel:    { fontSize: 8, letterSpacing: 2, textTransform: 'uppercase', fontWeight: '800', marginBottom: 2 },
  noticeText:     { fontSize: 13, fontWeight: '500', marginBottom: 4 },
  noticeTime:     { fontSize: 9, fontWeight: '600', marginTop: 2 },
  emptyNotifText: { fontSize: 12, fontStyle: 'italic', textAlign: 'center', marginVertical: 15 },

  // ── POPUP ──
  popupOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end', padding: 16, paddingBottom: 40,
  },
  popupBox: {
    borderRadius: 16, borderWidth: 1.5,
    overflow: 'hidden',
  },
  popupBarra: {
    height: 3,
  },
  popupContent: {
    flexDirection: 'row', alignItems: 'flex-start',
    padding: 18, gap: 14,
  },
  popupIcono:  { fontSize: 28, marginTop: 2 },
  popupTextos: { flex: 1 },
  popupTitulo: { fontSize: 15, fontWeight: '800', marginBottom: 6 },
  popupMensaje:{ color: '#ccc', fontSize: 13, lineHeight: 20 },
  popupFooter: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: 18, paddingBottom: 14,
  },
  popupCuenta: { fontSize: 11, fontWeight: '600' },
  popupCerrar: {
    borderWidth: 1, borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 6,
  },
});
