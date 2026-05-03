// ============================================================
// opcionesAlumno/Horario.tsx
// ============================================================
// Pantalla de horario del alumno.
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

export default function Horario() {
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

  // ── Aquí va tu lógica real de fetch del horario ──
  // const [horario, setHorario] = useState([]);
  // useEffect(() => { fetch(...).then(...) }, []);

  // Ejemplo de datos — reemplaza con tu API
  const dias = [
    { dia: 'Lunes',     clases: ['07:00 – Matemáticas', '08:00 – Física', '09:00 – Inglés'] },
    { dia: 'Martes',    clases: ['07:00 – Programación', '09:00 – Historia'] },
    { dia: 'Miércoles', clases: ['08:00 – Matemáticas', '10:00 – Física'] },
    { dia: 'Jueves',    clases: ['07:00 – Inglés', '08:00 – Programación'] },
    { dia: 'Viernes',   clases: ['07:00 – Historia', '09:00 – Matemáticas'] },
  ];

  return (
    <HamburgerAlumno
      nombre={nombre}
      nombreCompleto={nombreCompleto}
      numControl={numControl}
      grupo={grupo}
      params={flatParams}
    >
      <ScrollView contentContainerStyle={styles.container}>

        <Text style={styles.title}>Horario</Text>

        {/* ── LISTA DE DÍAS ──
            Reemplaza `dias` con tus datos reales del API */}
        {dias.map((item, i) => (
          <View key={i} style={styles.scheduleItem}>
            <Text style={styles.scheduleDay}>{item.dia}</Text>
            {item.clases.map((clase, j) => (
              <Text key={j} style={styles.scheduleClass}>• {clase}</Text>
            ))}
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
  scheduleItem: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#9e2323',
  },
  scheduleDay: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
    marginBottom: 6,
  },
  scheduleClass: {
    color: '#999',
    fontSize: 13,
    lineHeight: 22,
  },
  note: {
    color: '#444',
    fontSize: 11,
    marginTop: 18,
    textAlign: 'center',
  },
});
