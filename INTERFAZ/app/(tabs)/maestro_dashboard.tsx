// ============================================================
// maestro_dashboard.tsx  —  INICIO (pantalla principal)
// app/(tabs)/maestro_dashboard.tsx
// ============================================================
// Solo contiene el contenido de "Inicio":
//   - Hero section con avatar + datos del maestro
//   - Grid 2x2 de estadísticas
//   - Botón cerrar sesión
//
// El menú hamburguesa viene del componente HamburgerMaestro.
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import HamburgerMaestro from '../../components/HamburgerMaestro';

export default function DashboardMaestro() {
  const [hasMounted, setHasMounted] = useState(false);
  const params = useLocalSearchParams();
  const router = useRouter();

  // ---- Extraer parámetros de la ruta ----
  const rawEmpleado = params.numEmpleado ?? params.id_empleado ?? params.id ?? '';
  const numEmpleado = Array.isArray(rawEmpleado) ? rawEmpleado[0] : String(rawEmpleado);

  const rawNombre   = params.nombre ?? params.name ?? params.n ?? '';
  const n           = Array.isArray(rawNombre) ? rawNombre[0] : String(rawNombre);

  const rawApellido = params.apellido ?? params.apellidos ?? params.ap ?? '';
  const ap          = Array.isArray(rawApellido) ? rawApellido[0] : String(rawApellido);

  const rawMateria  = params.materia ?? params.asignatura ?? '';
  const materia     = Array.isArray(rawMateria) ? rawMateria[0] : String(rawMateria) || undefined;

  // Inicial del nombre para el avatar
  const inicial = n ? String(n).charAt(0).toUpperCase() : '?';

  // Params planos para pasarlos al componente
  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)])
  );

  useEffect(() => { setHasMounted(true); }, []);
  if (!hasMounted) return <View style={{ flex: 1, backgroundColor: '#0a0a0a' }} />;

  return (
    // ---- HamburgerMaestro envuelve TODO el contenido ----
    <HamburgerMaestro
      n={n}
      ap={ap}
      numEmpleado={numEmpleado}
      materia={materia}
      params={flatParams}
    >
      <ScrollView contentContainerStyle={styles.container}>

        {/* ---- Hero: pantalla dividida avatar + datos ---- */}
        <View style={styles.heroSection}>
          <View style={styles.heroBg} />
          <View style={styles.heroBg2} />

          {/* Avatar circular con inicial */}
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              <Text style={styles.avatarLetter}>{inicial}</Text>
            </View>
            <View style={styles.avatarBadge} />
          </View>

          {/* Datos del maestro */}
          <View style={styles.heroText}>
            <Text style={styles.heroTag}>👨‍🏫 Personal Docente</Text>
            <Text style={styles.heroName}>{n}{'\n'}{ap}</Text>
            <View style={styles.pillsRow}>
              <View style={styles.pillEmp}>
                <Text style={styles.pillEmpText}>Emp. {numEmpleado}</Text>
              </View>
              <View style={styles.pillMat}>
                <Text style={styles.pillMatText}>{materia ?? '—'}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ---- Grid 2x2 de estadísticas ---- */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, styles.statRed]}>
            <Text style={styles.statIcon}>👥</Text>
            <Text style={styles.statNum}>5</Text>
            <Text style={styles.statLabel}>Grupos</Text>
          </View>
          <View style={[styles.statCard, styles.statBlue]}>
            <Text style={styles.statIcon}>🎓</Text>
            <Text style={styles.statNum}>142</Text>
            <Text style={styles.statLabel}>Alumnos</Text>
          </View>
          <View style={[styles.statCard, styles.statGreen]}>
            <Text style={styles.statIcon}>📅</Text>
            <Text style={styles.statNum}>87%</Text>
            <Text style={styles.statLabel}>Asistencia hoy</Text>
          </View>
          <View style={[styles.statCard, styles.statGold]}>
            <Text style={styles.statIcon}>📊</Text>
            <Text style={styles.statNum}>8.4</Text>
            <Text style={styles.statLabel}>Promedio gral.</Text>
          </View>
        </View>

        {/* ---- Cerrar sesión ---- */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.logoutText}>CERRAR SESIÓN</Text>
        </TouchableOpacity>

      </ScrollView>
    </HamburgerMaestro>
  );
}

// ---- ESTILOS (solo los de esta pantalla) ----
const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0a0a0a',
    paddingBottom: 60,
  },
  heroSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 22,
    backgroundColor: '#0f0808',
    borderBottomWidth: 1,
    borderBottomColor: '#1e1212',
    gap: 18,
    position: 'relative',
    overflow: 'hidden',
  },
  heroBg: {
    position: 'absolute',
    top: -50, right: -50,
    width: 160, height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(158,35,35,0.06)',
  },
  heroBg2: {
    position: 'absolute',
    bottom: -30, left: 0,
    width: 90, height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(158,35,35,0.04)',
  },
  avatarWrap: {
    position: 'relative',
    flexShrink: 0,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#9e2323',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#c43030',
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
    backgroundColor: '#4caf7d',
    borderWidth: 2,
    borderColor: '#0f0808',
  },
  heroText: { flex: 1 },
  heroTag: {
    fontSize: 9,
    letterSpacing: 2,
    color: '#9e2323',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  heroName: {
    fontSize: 20,
    fontWeight: '900',
    color: '#fff',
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
    backgroundColor: '#1a0a0a',
    borderWidth: 1,
    borderColor: '#9e2323',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pillEmpText: {
    color: '#9e2323',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  pillMat: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pillMatText: {
    color: '#555',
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
    backgroundColor: '#111',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    overflow: 'hidden',
  },
  statRed:   { borderTopColor: '#9e2323', borderTopWidth: 2 },
  statBlue:  { borderTopColor: '#2c3e50', borderTopWidth: 2 },
  statGreen: { borderTopColor: '#1a6b3c', borderTopWidth: 2 },
  statGold:  { borderTopColor: '#8a6800', borderTopWidth: 2 },
  statIcon: { fontSize: 20, marginBottom: 8 },
  statNum: {
    fontSize: 30,
    fontWeight: '900',
    color: '#fff',
    fontStyle: 'italic',
    lineHeight: 32,
  },
  statLabel: {
    fontSize: 9,
    letterSpacing: 2,
    color: '#555',
    textTransform: 'uppercase',
    marginTop: 4,
  },
  logoutButton: {
    marginHorizontal: 16,
    marginTop: 8,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    borderRadius: 8,
    alignItems: 'center',
  },
  logoutText: {
    color: '#333',
    fontSize: 10,
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
});
