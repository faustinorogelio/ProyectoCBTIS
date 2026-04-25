// ============================================================
// alumno_dashboard.tsx  —  INICIO (pantalla principal)
// ============================================================
// Ahora solo contiene el contenido de "Inicio":
//   - Tarjeta con info del alumno
//   - Código QR de asistencia
//   - Botón de cerrar sesión
//
// El menú hamburguesa viene del componente HamburgerAlumno.
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import HamburgerAlumno from '../../components/HamburgerAlumno';

export default function DashboardAlumno() {
  const [hasMounted, setHasMounted] = useState(false);
  const [aleatorio, setAleatorio] = useState('');

  const params = useLocalSearchParams();
  const router  = useRouter();

  // ---- Extraer parámetros de la ruta ----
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

  const grado  = Array.isArray(params.grado)  ? params.grado[0]  : params.grado;
  const turno  = Array.isArray(params.turno)  ? params.turno[0]  : params.turno;
  const grupo  = Array.isArray(params.grupo)  ? params.grupo[0]  : params.grupo;

  const nombreCompleto = `${nombre} ${apellido_paterno} ${apellido_materno}`.trim();

  // ---- Montar y generar código aleatorio del QR ----
  useEffect(() => {
    const nuevoCodigo = Math.random().toString(36).substring(2, 8).toUpperCase();
    setAleatorio(nuevoCodigo);
    setHasMounted(true);
  }, []);

  if (!hasMounted) {
    return <View style={{ flex: 1, backgroundColor: '#000' }} />;
  }

  const qrUrl = `https://proyectocbtis-production.up.railway.app/api/get_qr/${numControl}/${aleatorio}`;

  return (
    // ---- HamburgerAlumno envuelve TODO el contenido ----
    <HamburgerAlumno
      nombre={nombre}
      nombreCompleto={nombreCompleto}
      numControl={numControl ?? ''}
      grupo={grupo ?? ''}
      params={Object.fromEntries(
        Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
      )}
    >
      <ScrollView contentContainerStyle={styles.container}>

        {/* ---- Tarjeta de info ---- */}
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Grupo:</Text>
            <Text style={styles.value}>{grupo}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>No. Control:</Text>
            <Text style={styles.value}>{numControl}</Text>
          </View>
          <Text style={styles.fullName}>{nombreCompleto}</Text>
        </View>

        {/* ---- Código QR ---- */}
        <View style={styles.qrSection}>
          <Text style={styles.qrInstruction}>
            Presenta este código para tu asistencia
          </Text>
          <View style={styles.qrWrapper}>
            <Image
              source={{ uri: qrUrl }}
              style={styles.qrImage}
              key={numControl}
            />
          </View>
        </View>

        {/* ---- Cerrar sesión ---- */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </TouchableOpacity>

      </ScrollView>
    </HamburgerAlumno>
  );
}

// ---- ESTILOS (solo los de esta pantalla) ----
const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    paddingBottom: 60,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  card: {
    width: '100%',
    backgroundColor: '#111',
    borderRadius: 15,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#9e2323',
    marginBottom: 40,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  label: {
    color: '#555',
    fontWeight: 'bold',
  },
  value: {
    color: '#fff',
  },
  fullName: {
    color: '#fff',
    fontSize: 18,
    marginTop: 10,
    flexWrap: 'wrap',
    fontWeight: '600',
  },
  qrSection: {
    alignItems: 'center',
    width: '100%',
  },
  qrInstruction: {
    color: '#aaa',
    marginBottom: 20,
    fontSize: 14,
  },
  qrWrapper: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 20,
    elevation: 10,
  },
  qrImage: {
    width: 220,
    height: 220,
  },
  logoutButton: {
    marginTop: 40,
    padding: 20,
  },
  logoutText: {
    color: '#9e2323',
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
});
