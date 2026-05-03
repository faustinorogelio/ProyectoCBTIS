// ============================================================
// opcionesMaestro/Asistencias.tsx
// ============================================================
// Pantalla de asistencias del maestro.
// Usa HamburgerMaestro para el menú lateral.
// ============================================================

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

export default function Asistencias() {
  const [hasMounted, setHasMounted] = useState(false);
  const params = useLocalSearchParams();

  const rawEmpleado = params.numEmpleado ?? params.id_empleado ?? params.id ?? '';
  const numEmpleado = Array.isArray(rawEmpleado) ? rawEmpleado[0] : String(rawEmpleado);
  const rawNombre   = params.nombre ?? params.name ?? '';
  const n           = Array.isArray(rawNombre) ? rawNombre[0] : String(rawNombre);
  const rawApellido = params.apellido ?? params.apellidos ?? '';
  const ap          = Array.isArray(rawApellido) ? rawApellido[0] : String(rawApellido);
  const rawMateria  = params.materia ?? params.asignatura ?? '';
  const materia     = Array.isArray(rawMateria) ? rawMateria[0] : String(rawMateria) || undefined;

  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)])
  );

  useEffect(() => { setHasMounted(true); }, []);
  if (!hasMounted) return <View style={{ flex: 1, backgroundColor: '#0a0a0a' }} />;

  // ── Aquí va tu lógica real de fetch de asistencias ──
  // const [asistencias, setAsistencias] = useState([]);
  // useEffect(() => { fetch(...).then(...) }, []);

  const asistencias = [
    { nombre: 'García López, Ana',       estado: 'Presente' },
    { nombre: 'Martínez Ruiz, Carlos',   estado: 'Tardanza' },
    { nombre: 'Pérez Torres, Diana',     estado: 'Presente' },
    { nombre: 'López Hernández, Emilio', estado: 'Ausente'  },
    { nombre: 'Ramírez Cruz, Fernanda',  estado: 'Presente' },
    { nombre: 'Sánchez Morales, Gael',   estado: 'Presente' },
    { nombre: 'Torres Ávila, Hana',      estado: 'Ausente'  },
  ];

  const presentes = asistencias.filter(a => a.estado === 'Presente').length;
  const ausentes  = asistencias.filter(a => a.estado === 'Ausente').length;
  const tardanzas = asistencias.filter(a => a.estado === 'Tardanza').length;

  const getStatusStyle = (estado: string) => {
    if (estado === 'Presente') return styles.statusPresent;
    if (estado === 'Ausente')  return styles.statusAbsent;
    return styles.statusLate;
  };

  return (
    <HamburgerMaestro
      n={n}
      ap={ap}
      numEmpleado={numEmpleado}
      materia={materia}
      params={flatParams}
    >
      <ScrollView contentContainerStyle={styles.container}>

        <Text style={styles.title}>📅  Asistencias – Hoy</Text>

        {/* ── RESUMEN: 3 cajas de colores ── */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryBox, styles.summaryPresent]}>
            <Text style={styles.summaryNum}>{presentes}</Text>
            <Text style={styles.summaryLabel}>Presentes</Text>
          </View>
          <View style={[styles.summaryBox, styles.summaryAbsent]}>
            <Text style={styles.summaryNum}>{ausentes}</Text>
            <Text style={styles.summaryLabel}>Ausentes</Text>
          </View>
          <View style={[styles.summaryBox, styles.summaryLate]}>
            <Text style={styles.summaryNum}>{tardanzas}</Text>
            <Text style={styles.summaryLabel}>Tardanzas</Text>
          </View>
        </View>

        {/* ── LISTA DE ALUMNOS ──
            Reemplaza `asistencias` con tus datos reales del API */}
        {asistencias.map((item, i) => (
          <View key={i} style={styles.attendanceItem}>
            <Text style={styles.attendanceName}>{item.nombre}</Text>
            <Text style={[styles.attendanceStatus, getStatusStyle(item.estado)]}>
              {item.estado}
            </Text>
          </View>
        ))}

        <Text style={styles.note}>* Datos de ejemplo — conecta tu API aquí</Text>

      </ScrollView>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0a0a0a',
    padding: 20,
    paddingBottom: 60,
  },
  title: {
    color: '#9e2323',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 16,
    gap: 8,
  },
  summaryBox: {
    flex: 1,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  summaryPresent: { backgroundColor: '#0d2e1a' },
  summaryAbsent:  { backgroundColor: '#2e0d0d' },
  summaryLate:    { backgroundColor: '#2e200d' },
  summaryNum: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
  },
  summaryLabel: {
    fontSize: 10,
    color: '#aaa',
    marginTop: 2,
  },
  attendanceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111',
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
  },
  attendanceName: {
    color: '#ccc',
    fontSize: 13,
    flex: 1,
  },
  attendanceStatus: {
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    overflow: 'hidden',
    textAlign: 'center',
  },
  statusPresent: { color: '#4caf7d', backgroundColor: '#0d2e1a' },
  statusAbsent:  { color: '#e05555', backgroundColor: '#2e0d0d' },
  statusLate:    { color: '#f0b429', backgroundColor: '#2e200d' },
  note: {
    color: '#333',
    fontSize: 11,
    marginTop: 18,
    textAlign: 'center',
  },
});
