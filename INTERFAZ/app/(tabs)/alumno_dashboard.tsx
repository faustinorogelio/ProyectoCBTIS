// ============================================================
// BLOQUE 1: IMPORTACIONES
// ============================================================
import React, { useState, useEffect } from 'react';
import {
  View, Text, Image, StyleSheet,
  TouchableOpacity, ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import HamburgerAlumno from '../../components/HamburgerAlumno';
import { useAppColorScheme } from '../../hooks/useAppColorScheme';
// ─── MODO CLARO — imagen 1 ────────────────────────────────────────────────────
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
  qrMidBg:         '#FDFCFB',
  qrFrameBg:       '#FFFFFF',
  qrOuterBorder:   '#69152B',
  chip:            'rgba(46,125,50,0.1)',
  chipBorder:      'rgba(46,125,50,0.3)',
  chipText:        '#2E7D32',
  badge:           '#2E7D32',
  logoutBorder:    '#E8E4E0',
  logoutText:      '#B0A8A0',
  heroLine:        '#69152B',
};

// ─── MODO OSCURO — imagen 2 ────────────────────────────────────────────────────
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
  qrMidBg:         '#121212',
  qrFrameBg:       '#1E1014',
  qrOuterBorder:   '#8C1C39',
  chip:            'rgba(46,125,50,0.1)',
  chipBorder:      'rgba(46,125,50,0.3)',
  chipText:        '#4caf7d',
  badge:           '#4caf7d',
  logoutBorder:    '#2A1A1E',
  logoutText:      '#4A3A3E',
  heroLine:        '#8C1C39',
};

export default function DashboardAlumno() {
  const scheme = useAppColorScheme();
  const C = scheme === 'dark' ? dark : light;

  // ============================================================
  // BLOQUE 2: ESTADOS
  // ============================================================
  const [hasMounted, setHasMounted] = useState(false);
  const [aleatorio, setAleatorio]   = useState('');
  const [fotoError, setFotoError]   = useState(false);
  const params = useLocalSearchParams();
  const router = useRouter();

  // ============================================================
  // BLOQUE 3: PARÁMETROS
  // ============================================================
  const numControl = Array.isArray(params.numControl)
    ? params.numControl[0] : params.numControl;
  const nombre = (Array.isArray(params.nombre)
    ? params.nombre[0] : params.nombre) || '';
  const apellido_paterno = (Array.isArray(params.apellido_paterno)
    ? params.apellido_paterno[0] : params.apellido_paterno)
    || (Array.isArray(params.ap_pat) ? params.ap_pat[0] : params.ap_pat) || '';
  const apellido_materno = (Array.isArray(params.apellido_materno)
    ? params.apellido_materno[0] : params.apellido_materno)
    || (Array.isArray(params.ap_mat) ? params.ap_mat[0] : params.ap_mat) || '';
  const grupo = Array.isArray(params.grupo) ? params.grupo[0] : params.grupo;
  const aula = Array.isArray(params.aula) ? params.turno[0] : params.aula;
  const especialidad = Array.isArray(params.especialidad) ? params.especialidad[0] : params.especialidad;
  const nombreCompleto = `${nombre} ${apellido_paterno} ${apellido_materno}`.trim();
  const inicial = nombre ? nombre.charAt(0).toUpperCase() : '?';

  const valorRecibido = Array.isArray(params.enLaEscuela)
    ? params.enLaEscuela[0]
    : params.enLaEscuela;
  const [enLaEscuela, setEnLaEscuela] = useState(String(valorRecibido) === "1");

  // ============================================================
  // BLOQUE 4: EFECTO DE MONTAJE
  // ============================================================
  useEffect(() => {
    const nuevoCodigo = Math.random().toString(36).substring(2, 8).toUpperCase();
    setAleatorio(nuevoCodigo);

    const consultarEstadoSimple = async () => {
      try {
        const respuesta = await fetch(
          `https://proyectocbtis-production.up.railway.app/api/alumno/estado/${numControl}?t=${Date.now()}`
        );
        const data = await respuesta.json();
        if (respuesta.ok) {
          setEnLaEscuela(String(data.enLaEscuela) === "1");
        }
      } catch (e) {
        console.error("Error:", e);
      }
    };

    consultarEstadoSimple();
    const intervalo = setInterval(consultarEstadoSimple, 10000);

    setHasMounted(true);
    return () => clearInterval(intervalo);
  }, [numControl]);

  if (!hasMounted) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  // ============================================================
  // BLOQUE 5: URL DEL QR
  // ============================================================
  const qrUrl = `https://proyectocbtis-production.up.railway.app/api/get_qr/${numControl}/${aleatorio}`;

  return (
    <HamburgerAlumno
      nombre={nombre}
      nombreCompleto={nombreCompleto}
      numControl={numControl ?? ''}
      grupo={grupo ?? ''}
      params={{
        ...Object.fromEntries(
          Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
        ),
        especialidad: especialidad ?? '',
        aula: aula ?? '',
        nombre: nombre,
        apellido_paterno: apellido_paterno,
        apellido_materno: apellido_materno,
        numControl: numControl ?? '',
        grupo: grupo ?? '',
      }}
    >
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
                  source={{ uri: `https://proyectocbtis-production.up.railway.app/api/get_foto/${numControl}` }}
                  style={[styles.avatarPhoto, { borderColor: C.accentBorder }]}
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
              <Text style={[styles.heroTag, { color: C.textMuted }]}>👩‍🎓 Estudiante · CBTis 149</Text>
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
              <Text style={[styles.hStatNum, { color: C.text }]}>{especialidad ?? '—'}</Text>
              <Text style={[styles.hStatLabel, { color: C.textMuted }]}>Especialidad</Text>
            </View>
            <View style={[styles.hStatSep, { backgroundColor: C.divider }]} />
            <View style={styles.hStat}>
              <Text style={[styles.hStatNum, { color: C.text }]}>{grupo ?? '—'}</Text>
              <Text style={[styles.hStatLabel, { color: C.textMuted }]}>Grupo</Text>
            </View>
            <View style={[styles.hStatSep, { backgroundColor: C.divider }]} />
            <View style={styles.hStat}>
              <Text style={[styles.hStatNum, { color: C.text }]}>{aula ?? 'Mat'}</Text>
              <Text style={[styles.hStatLabel, { color: C.textMuted }]}>Aula</Text>
            </View>
          </View>
        </View>

        {/* ══ SECCIÓN QR ══ */}
        <View style={styles.qrSection}>

          <View style={styles.qrTopRow}>
            <Text style={[styles.qrLabel, { color: C.textMuted }]}>Código de asistencia</Text>
            <View style={[styles.qrChip, { backgroundColor: C.chip, borderColor: C.chipBorder }]}>
              <View style={[styles.chipDot, { backgroundColor: C.badge }]} />
              <Text style={[styles.chipText, { color: C.chipText }]}>ACTIVO</Text>
            </View>
          </View>

          <View style={[styles.qrOuter, { borderColor: C.qrOuterBorder }]}>
            <View style={[styles.qrMid, { backgroundColor: C.qrMidBg }]}>
              <View style={[styles.qrFrame, { backgroundColor: C.qrFrameBg }]}>
                <View style={[styles.corner, styles.cornerTL, { borderColor: C.accent }]} />
                <View style={[styles.corner, styles.cornerTR, { borderColor: C.accent }]} />
                <View style={[styles.corner, styles.cornerBL, { borderColor: C.accent }]} />
                <View style={[styles.corner, styles.cornerBR, { borderColor: C.accent }]} />

                <View style={styles.qrWrapper}>
                  <Image
                    source={{
                      uri: `https://proyectocbtis-production.up.railway.app/api/get_qr/${numControl}/${aleatorio}`,
                      cache: 'reload'
                    }}
                    style={styles.qrImage}
                    key={`${numControl}-${aleatorio}`}
                    onLoadStart={() => console.log("Cargando QR...")}
                    onError={(e) => console.error("Error QR:", e.nativeEvent.error)}
                  />
                </View>
              </View>
            </View>
          </View>

          <View style={[styles.qrFooter, { backgroundColor: C.card, borderColor: C.cardBorder }]}>
            <View>
              <Text style={[styles.qrFooterName, { color: C.textSub }]}>{nombreCompleto}</Text>
              <Text style={[styles.qrFooterSub, { color: C.textMuted }]}>No. Control · {numControl}</Text>
            </View>
            <Text style={styles.qrFooterIcon}>🎓</Text>
          </View>
        </View>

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
  container: {
    flexGrow: 1,
    padding: 16,
    gap: 16,
  },

  // ── Hero Card ──
  heroCard: {
    width: '100%',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  heroLine: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 3,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  heroCircle1: {
    position: 'absolute',
    top: -30, right: -30,
    width: 120, height: 120,
    borderRadius: 60,
  },
  heroCircle2: {
    position: 'absolute',
    bottom: -20, left: -20,
    width: 80, height: 80,
    borderRadius: 40,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 8,
  },
  avatarWrap: { position: 'relative' },
  avatarPhoto: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 2,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLetter: {
    fontSize: 26,
    fontWeight: '900',
    color: '#fff',
    fontStyle: 'italic',
  },
  avatarStatus: {
    position: 'absolute',
    bottom: 2, right: 2,
    width: 12, height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#fff',
  },
  heroText: { flex: 1 },
  heroTag: {
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 4,
  },
  heroName: {
    fontSize: 16,
    fontWeight: '900',
    fontStyle: 'italic',
    marginBottom: 10,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  pillGrupo: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillGrupoText: { fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  pillCtrl: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillCtrlText: { fontSize: 9, letterSpacing: 1 },
  heroStatsDivider: {
    width: '100%',
    height: 1,
    marginVertical: 14,
  },
  heroStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  hStat: { flex: 1, alignItems: 'center' },
  hStatNum: {
    fontSize: 18,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  hStatLabel: {
    fontSize: 8,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginTop: 3,
  },
  hStatSep: {
    width: 1,
    height: 30,
  },

  // ── Sección QR ──
  qrSection: {
    alignItems: 'center',
    width: '100%',
    gap: 14,
    marginBottom: 16,
  },
  qrTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  qrLabel: {
    fontSize: 9,
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  qrChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipDot: {
    width: 6, height: 6,
    borderRadius: 3,
  },
  chipText: { fontSize: 8, fontWeight: '700', letterSpacing: 1 },
  qrOuter: {
    padding: 3,
    borderRadius: 26,
    borderWidth: 3,
  },
  qrMid: {
    borderRadius: 22,
    padding: 8,
  },
  qrFrame: {
    borderRadius: 16,
    padding: 14,
    position: 'relative',
  },
  corner: { position: 'absolute', width: 18, height: 18 },
  cornerTL: { top: 7, left: 7, borderTopWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 3 },
  cornerTR: { top: 7, right: 7, borderTopWidth: 2, borderRightWidth: 2, borderTopRightRadius: 3 },
  cornerBL: { bottom: 7, left: 7, borderBottomWidth: 2, borderLeftWidth: 2, borderBottomLeftRadius: 3 },
  cornerBR: { bottom: 7, right: 7, borderBottomWidth: 2, borderRightWidth: 2, borderBottomRightRadius: 3 },
  qrWrapper: {
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 10,
  },
  qrImage: { width: 220, height: 220 },
  qrFooter: {
    width: '100%',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qrFooterName: {
    fontSize: 13,
    fontWeight: '700',
    fontStyle: 'italic',
    marginBottom: 3,
  },
  qrFooterSub: {
    fontSize: 9,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  qrFooterIcon: { fontSize: 22 },

  // ── Cerrar sesión ──
  logoutButton: {
    width: '100%',
    paddingVertical: 14,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
  },
  logoutText: {
    fontSize: 10,
    letterSpacing: 3,
    textTransform: 'uppercase',
  },

  // ── Sección de avisos ──
  noticesSection: {
    width: '100%',
    gap: 10,
    marginBottom: 4,
  },
  noticesTitle: {
    fontSize: 9,
    letterSpacing: 3,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  noticeCard: {
    width: '100%',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    position: 'relative',
    overflow: 'hidden',
  },
  noticeAccent: {
    position: 'absolute',
    top: 0, left: 0, bottom: 0,
    width: 3,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
  },
  noticeIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  noticeEmoji: { fontSize: 16 },
  noticeBody: { flex: 1 },
  noticeLabel: {
    fontSize: 8,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  noticeText: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  noticeTime: {
    fontSize: 9,
    letterSpacing: 1,
  },
  noticeRed: {},
  noticeBlue: {},
  noticeGreen: {},
});