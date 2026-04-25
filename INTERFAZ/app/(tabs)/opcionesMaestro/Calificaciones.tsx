// ============================================================
// opcionesMaestro/Calificaciones.tsx
// ============================================================
// Pantalla de calificaciones del maestro.
// Usa HamburgerMaestro para el menú lateral.
// ============================================================

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

export default function Calificaciones() {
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

  // ── Aquí va tu lógica real de fetch de calificaciones ──
  // const [alumnos, setAlumnos] = useState([]);
  // useEffect(() => { fetch(...).then(...) }, []);

  const alumnos = [
    { nombre: 'García López, Ana',      p1: 9,  p2: 10, p3: 9  },
    { nombre: 'Martínez Ruiz, Carlos',  p1: 7,  p2: 6,  p3: 8  },
    { nombre: 'Pérez Torres, Diana',    p1: 10, p2: 9,  p3: 10 },
    { nombre: 'López Hdz., Emilio',     p1: 5,  p2: 6,  p3: 5  },
    { nombre: 'Ramírez Cruz, Fernanda', p1: 8,  p2: 9,  p3: 8  },
    { nombre: 'Sánchez Mor., Gael',     p1: 7,  p2: 7,  p3: 8  },
    { nombre: 'Torres Ávila, Hana',     p1: 6,  p2: 5,  p3: 7  },
  ];

  return (
    <HamburgerMaestro
      n={n}
      ap={ap}
      numEmpleado={numEmpleado}
      materia={materia}
      params={flatParams}
    >
      <ScrollView contentContainerStyle={styles.container}>

        <Text style={styles.title}>📊  Calificaciones</Text>

        {/* ── TABLA DE ALUMNOS ──
            Reemplaza `alumnos` con tus datos reales del API */}
        <View style={styles.table}>

          {/* Encabezado */}
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2 }]}>Alumno</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P1</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P2</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P3</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>Prom.</Text>
          </View>

          {/* Filas */}
          {alumnos.map((item, i) => {
            const prom     = ((item.p1 + item.p2 + item.p3) / 3).toFixed(1);
            const aprobado = parseFloat(prom) >= 7;
            return (
              <View
                key={i}
                style={[styles.tableRow, i % 2 === 0 && styles.tableRowAlt]}
              >
                <Text style={[styles.tableCell, { flex: 2, fontSize: 12 }]}>
                  {item.nombre}
                </Text>
                <Text style={styles.tableCell}>{item.p1}</Text>
                <Text style={styles.tableCell}>{item.p2}</Text>
                <Text style={styles.tableCell}>{item.p3}</Text>
                <Text style={[
                  styles.tableCell,
                  styles.promText,
                  aprobado ? styles.promAprobado : styles.promReprobado,
                ]}>
                  {prom}
                </Text>
              </View>
            );
          })}
        </View>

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
  table: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1a1a1a',
  },
  tableHeader: {
    backgroundColor: '#9e2323',
  },
  tableHeaderText: {
    color: '#fff',
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  tableRowAlt: {
    backgroundColor: '#111',
  },
  tableCell: {
    color: '#ccc',
    fontSize: 13,
    flex: 1,
    textAlign: 'center',
  },
  promText: {
    fontWeight: '800',
    fontSize: 13,
  },
  promAprobado:  { color: '#4caf7d' },
  promReprobado: { color: '#e05555' },
  note: {
    color: '#333',
    fontSize: 11,
    marginTop: 18,
    textAlign: 'center',
  },
});
