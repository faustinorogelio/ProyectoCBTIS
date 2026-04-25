// ============================================================
// opcionesAlumno/registrosAsistencia.tsx
// ============================================================
// Pantalla de registros de asistencia del alumno.
// Usa HamburgerAlumno para el menú lateral.
// ============================================================

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerAlumno from '../../../components/HamburgerAlumno';

export default function RegistrosAsistencia() {
  const params = useLocalSearchParams();

  const nombre = (Array.isArray(params.nombre) ? params.nombre[0] : params.nombre) || '';
  const apellido_paterno = (Array.isArray(params.apellido_paterno) ? params.apellido_paterno[0] : params.apellido_paterno) || '';
  const apellido_materno = (Array.isArray(params.apellido_materno) ? params.apellido_materno[0] : params.apellido_materno) || '';
  const numControl = (Array.isArray(params.numControl) ? params.numControl[0] : params.numControl) || '';
  const grupo  = (Array.isArray(params.grupo)  ? params.grupo[0]  : params.grupo)  || '';
  const nombreCompleto = `${nombre} ${apellido_paterno} ${apellido_materno}`.trim();

  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
  ) as Record<string, string>;

  // ── Aquí va tu lógica real de fetch de registros ──
  // const [registros, setRegistros] = useState([]);
  // useEffect(() => { fetch(...).then(...) }, []);

  // Ejemplo de datos — reemplaza con tu API
  const registros = [
    { fecha: '21 Abr 2026', estado: 'Presente',  hora: '07:02' },
    { fecha: '22 Abr 2026', estado: 'Tardanza',  hora: '07:18' },
    { fecha: '23 Abr 2026', estado: 'Ausente',   hora: '--:--' },
    { fecha: '24 Abr 2026', estado: 'Presente',  hora: '06:58' },
    { fecha: '25 Abr 2026', estado: 'Presente',  hora: '07:01' },
  ];

  const getStatusStyle = (estado: string) => {
    if (estado === 'Presente') return styles.statusPresent;
    if (estado === 'Ausente')  return styles.statusAbsent;
    return styles.statusLate;
  };

  return (
    <HamburgerAlumno
      nombre={nombre}
      nombreCompleto={nombreCompleto}
      numControl={numControl}
      grupo={grupo}
      params={flatParams}
    >
      <ScrollView contentContainerStyle={styles.container}>

        <Text style={styles.title}>Registros de Asistencia</Text>

        {/* ── LISTA DE REGISTROS ──
            Reemplaza `registros` con tus datos reales del API */}
        {registros.map((item, i) => (
          <View key={i} style={styles.recordItem}>
            <Text style={styles.recordDate}>{item.fecha}</Text>
            <Text style={[styles.recordStatus, getStatusStyle(item.estado)]}>
              {item.estado}
            </Text>
            <Text style={styles.recordTime}>{item.hora}</Text>
          </View>
        ))}

        <Text style={styles.note}>* Datos de ejemplo — conecta tu API aquí</Text>

      </ScrollView>
    </HamburgerAlumno>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#000',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 60,
  },
  title: {
    color: '#9e2323',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 20,
  },
  recordItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111',
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
  },
  recordDate: {
    color: '#aaa',
    fontSize: 13,
    flex: 1,
  },
  recordStatus: {
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    overflow: 'hidden',
    textAlign: 'center',
  },
  statusPresent: {
    color: '#4caf7d',
    backgroundColor: '#0d2e1a',
  },
  statusAbsent: {
    color: '#e05555',
    backgroundColor: '#2e0d0d',
  },
  statusLate: {
    color: '#f0b429',
    backgroundColor: '#2e200d',
  },
  recordTime: {
    color: '#666',
    fontSize: 12,
    flex: 1,
    textAlign: 'right',
  },
  note: {
    color: '#444',
    fontSize: 11,
    marginTop: 18,
    textAlign: 'center',
  },
});
