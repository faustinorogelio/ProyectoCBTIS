// ============================================================
// maestro_dashboard.tsx  —  INICIO (pantalla principal)
// app/(tabs)/maestro_dashboard.tsx
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  useColorScheme,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import HamburgerMaestro from '../../components/HamburgerMaestro';


// ─── MODO CLARO — imagen 1 ────────────────────────────────────────────────────
const light = {
  bg:            '#FDFCFB',
  heroBg:        '#FFFFFF',
  heroBorder:    '#E8E4E0',
  accentCircle:  'rgba(105,21,43,0.05)',
  accentCircle2: 'rgba(105,21,43,0.03)',
  accent:        '#69152B',
  accentAdmin:   '#2E7D32',
  text:          '#2D2D2D',
  textMuted:     '#6B6B6B',
  pillEmpBg:     '#F5E8EB',
  pillEmpBorder: '#69152B',
  pillEmpText:   '#69152B',
  pillMatBg:     '#F0EDEB',
  pillMatBorder: '#D4C8C0',
  pillMatText:   '#6B6B6B',
  statBg:        '#FFFFFF',
  statBorder:    '#E8E4E0',
  statRed:       '#69152B',
  statBlue:      '#2E7D32',
  statGreen:     '#D4AF37',
  statGold:      '#8a6800',
  logoutBorder:  '#E8E4E0',
  logoutText:    '#B0A8A0',
  badge:         '#2E7D32',
  badgeBorder:   '#FFFFFF',
};

// ─── MODO OSCURO — imagen 2 ────────────────────────────────────────────────────
const dark = {
  bg:            '#121212',
  heroBg:        '#1E1014',
  heroBorder:    '#2A1A1E',
  accentCircle:  'rgba(140,28,57,0.06)',
  accentCircle2: 'rgba(140,28,57,0.04)',
  accent:        '#8C1C39',
  accentAdmin:   '#3498db',
  text:          '#E0E0E0',
  textMuted:     '#C292A1',
  pillEmpBg:     '#2A1014',
  pillEmpBorder: '#8C1C39',
  pillEmpText:   '#CF6679',
  pillMatBg:     '#1E1014',
  pillMatBorder: '#2A1A1E',
  pillMatText:   '#C292A1',
  statBg:        '#1E1014',
  statBorder:    '#2A1A1E',
  statRed:       '#8C1C39',
  statBlue:      '#2c3e50',
  statGreen:     '#1a6b3c',
  statGold:      '#8a6800',
  logoutBorder:  '#2A1A1E',
  logoutText:    '#4A3A3E',
  badge:         '#4caf7d',
  badgeBorder:   '#1E1014',
};

export default function DashboardMaestro() {
  const [hasMounted, setHasMounted] = useState(false);
  const params = useLocalSearchParams();
  const router = useRouter();
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;

  // ---- Extraer parámetros de la ruta ----
  const rawEmpleado = params.numEmpleado ?? params.id ?? '';
  const numEmpleado = Array.isArray(rawEmpleado) ? rawEmpleado[0] : String(rawEmpleado);

  const rawNombre = params.nombre ?? '';
  const n = Array.isArray(rawNombre) ? rawNombre[0] : String(rawNombre);

  const rawApPat = params.apellido_paterno ?? '';
  const apPaterno = Array.isArray(rawApPat) ? rawApPat[0] : String(rawApPat);

  const rawApMat = params.apellido_materno ?? '';
  const apMaterno = Array.isArray(rawApMat) ? rawApMat[0] : String(rawApMat);

  const ap = `${apPaterno} ${apMaterno}`.trim();

  const rawMateria = params.materia ?? '';
  const materia = Array.isArray(rawMateria) ? rawMateria[0] : String(rawMateria) || undefined;

  const rawAdmin = params.esAdmin ?? '0';
  const esAdmin = (Array.isArray(rawAdmin) ? rawAdmin[0] : String(rawAdmin)) === '1';

  const inicial = n ? String(n).charAt(0).toUpperCase() : '?';

  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)])
  );

  useEffect(() => { setHasMounted(true); }, []);
  if (!hasMounted) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  return (
    <HamburgerMaestro
      n={n}
      ap={ap}
      numEmpleado={numEmpleado}
      materia={materia}
      params={flatParams}
    >
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>

            
            {/* ---- Hero (Sin Círculo de Actividad y con Avatar Restaurado) ---- */}
      <View style={[styles.heroSection, { backgroundColor: C.heroBg, borderBottomColor: C.heroBorder }]}>
        <View style={[styles.heroBg, { backgroundColor: C.accentCircle }]} />
        <View style={[styles.heroBg2, { backgroundColor: C.accentCircle2 }]} />

        {/* Contenedor del Avatar con la Inicial */}
        <View style={styles.avatarWrap}>
          <View style={[styles.avatar, { backgroundColor: esAdmin ? C.accentAdmin : C.accent, borderColor: C.heroBorder }]}>
            <Text style={styles.avatarLetter}>{inicial}</Text>
          </View>
          {/* Se eliminó el avatarBadge que hacía el puntito de actividad */}
        </View>

        <View style={styles.heroText}>
          <Text style={[styles.heroTag, { color: esAdmin ? C.accentAdmin : C.accent }]}>
            {esAdmin ? '🛡️ Administrador' : '👨‍🏫 Personal Docente'}
          </Text>

          <Text style={[styles.heroName, { color: C.text }]}>{n}{'\n'}{ap}</Text>

          <View style={styles.pillsRow}>
            <View style={[styles.pillEmp, { backgroundColor: C.pillEmpBg, borderColor: C.pillEmpBorder }]}>
              <Text style={[styles.pillEmpText, { color: C.pillEmpText }]}>ID: {numEmpleado}</Text>
            </View>

            {!esAdmin && (
              <View style={[styles.pillMat, { backgroundColor: C.pillMatBg, borderColor: C.pillMatBorder }]}>
                <Text style={[styles.pillMatText, { color: C.pillMatText }]}>{materia ?? 'Sin materia'}</Text>
              </View>
            )}
          </View>
        </View>
      </View>

       {/* ---- Grid 2x2 de estadísticas ---- */}
       {/*
       <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: C.statBg, borderColor: C.statBorder, borderTopColor: C.statRed }]}>
            <Text style={styles.statIcon}>👥</Text>
            <Text style={[styles.statNum, { color: C.text }]}>5</Text>
            <Text style={[styles.statLabel, { color: C.textMuted }]}>Grupos</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: C.statBg, borderColor: C.statBorder, borderTopColor: C.statBlue }]}>
            <Text style={styles.statIcon}>🎓</Text>
            <Text style={[styles.statNum, { color: C.text }]}>142</Text>
            <Text style={[styles.statLabel, { color: C.textMuted }]}>Alumnos</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: C.statBg, borderColor: C.statBorder, borderTopColor: C.statGreen }]}>
            <Text style={styles.statIcon}>📅</Text>
            <Text style={[styles.statNum, { color: C.text }]}>87%</Text>
            <Text style={[styles.statLabel, { color: C.textMuted }]}>Asistencia hoy</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: C.statBg, borderColor: C.statBorder, borderTopColor: C.statGold }]}>
            <Text style={styles.statIcon}>📊</Text>
            <Text style={[styles.statNum, { color: C.text }]}>8.4</Text>
            <Text style={[styles.statLabel, { color: C.textMuted }]}>Promedio gral.</Text>
          </View>
        </View>  */}
        {/* ---- BOTÓN PARA IR AL CÓDIGO DINÁMICO (Sin restricción de Admin) ---- */}
        <TouchableOpacity
          style={[
            styles.codigoButton, 
            { backgroundColor: C.heroBg, borderColor: C.pillEmpBorder }
          ]}
          onPress={() => router.push({
            pathname: '/opcionesMaestro/maestro_codigo' as any,
            params: { 
              clase_id: '1', // TODO: Reemplazar dinámicamente con el id real de la clase activa
              materia: materia ?? 'Clase'
            }
          })}
        >
          <Text style={styles.codigoIcon}>🔐</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.codigoTitle, { color: C.text }]}>TOKEN DINÁMICO 2FA</Text>
            <Text style={[styles.codigoSubtitle, { color: C.textMuted }]}>
              Generar pase de lista temporal para los alumnos.
            </Text>
          </View>
          <Text style={[styles.codigoFlecha, { color: C.pillEmpBorder }]}>➔</Text>
        </TouchableOpacity>
        {/* ---- Cerrar sesión ---- */}
        <TouchableOpacity
          style={[styles.logoutButton, { borderColor: C.logoutBorder }]}
          onPress={() => router.replace('/')}
        >
          <Text style={[styles.logoutText, { color: C.logoutText }]}>CERRAR SESIÓN</Text>
        </TouchableOpacity>

      </ScrollView>
    </HamburgerMaestro>
  );
}

// ---- ESTILOS ----
const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingBottom: 60,
  },
  heroSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 22,
    borderBottomWidth: 1,
    gap: 18,
    position: 'relative',
    overflow: 'hidden',
  },
  heroBg: {
    position: 'absolute',
    top: -50, right: -50,
    width: 160, height: 160,
    borderRadius: 80,
  },
  heroBg2: {
    position: 'absolute',
    bottom: -30, left: 0,
    width: 90, height: 90,
    borderRadius: 45,
  },
  avatarWrap: {
    position: 'relative',
    flexShrink: 0,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  avatarLetter: {
    fontSize: 30,
    fontWeight: '900',
    color: '#fff',
    fontStyle: 'italic',
  },
  avatarBadge: {
    position: 'absolute',
    bottom: 2, right: 2,
    width: 14, height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  heroText: { flex: 1 },
  heroTag: {
    fontSize: 9,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  heroName: {
    fontSize: 20,
    fontWeight: '900',
    fontStyle: 'italic',
    lineHeight: 22,
    marginBottom: 12,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  pillEmp: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pillEmpText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  pillMat: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pillMatText: {
    fontSize: 10,
    letterSpacing: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 10,
  },
  statCard: {
    width: '47%',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderTopWidth: 2,
    overflow: 'hidden',
  },
  statIcon: { fontSize: 20, marginBottom: 8 },
  statNum: {
    fontSize: 30,
    fontWeight: '900',
    fontStyle: 'italic',
    lineHeight: 32,
  },
  statLabel: {
    fontSize: 9,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  logoutButton: {
    marginHorizontal: 16,
    marginTop: 8,
    paddingVertical: 14,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
  },
  logoutText: {
    fontSize: 10,
    letterSpacing: 3,
    textTransform: 'uppercase',
  },

  codigoButton: {
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 8,
    padding: 16,
    borderWidth: 1.5,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  codigoIcon: { fontSize: 28 },
  codigoTitle: { fontSize: 13, fontWeight: '900', letterSpacing: 1, fontStyle: 'italic' },
  codigoSubtitle: { fontSize: 11, marginTop: 2, lineHeight: 14 },
  codigoFlecha: { fontSize: 16, fontWeight: 'bold' },
});