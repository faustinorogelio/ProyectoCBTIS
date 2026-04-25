// ============================================================
// opcionesAlumno/Boleta.tsx
// ============================================================
// Pantalla de calificaciones del alumno.
// Usa HamburgerAlumno para el menú lateral.
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerAlumno from '../../../components/HamburgerAlumno';

export default function Boleta() {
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

  // ── Aquí va tu lógica real de fetch de calificaciones ──
  // const [calificaciones, setCalificaciones] = useState([]);
  // useEffect(() => { fetch(...).then(...) }, []);

  return (
    <HamburgerAlumno
      nombre={nombre}
      nombreCompleto={nombreCompleto}
      numControl={numControl}
      grupo={grupo}
      params={flatParams}
    >
      <ScrollView contentContainerStyle={styles.container}>

        <Text style={styles.title}>Boleta de Calificaciones</Text>

        {/* ── TABLA DE CALIFICACIONES ──
            Reemplaza este ejemplo con tus datos reales del API */}
        <View style={styles.table}>
          {/* Encabezado */}
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>Materia</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P1</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P2</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P3</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>Final</Text>
          </View>

          {/* Ejemplo de filas — reemplázalas con .map() de tus datos */}
          {[
            { materia: 'Matemáticas',    p1: 8, p2: 9, p3: 8, final: 8.3 },
            { materia: 'Física',         p1: 7, p2: 8, p3: 9, final: 8.0 },
            { materia: 'Programación',   p1: 9, p2: 9, p3: 10, final: 9.3 },
            { materia: 'Inglés',         p1: 8, p2: 7, p3: 8, final: 7.7 },
            { materia: 'Historia',       p1: 6, p2: 7, p3: 7, final: 6.7 },
          ].map((row, i) => (
            <View
              key={i}
              style={[styles.tableRow, i % 2 !== 0 && styles.tableRowAlt]}
            >
              <Text style={[styles.tableCell, { flex: 2 }]}>{row.materia}</Text>
              <Text style={styles.tableCell}>{row.p1}</Text>
              <Text style={styles.tableCell}>{row.p2}</Text>
              <Text style={styles.tableCell}>{row.p3}</Text>
              <Text style={[styles.tableCell, styles.calText]}>{row.final}</Text>
            </View>
          ))}
        </View>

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
  table: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#222',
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
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  tableRowAlt: {
    backgroundColor: '#1a1a1a',
  },
  tableCell: {
    color: '#ccc',
    fontSize: 13,
    flex: 1,
  },
  calText: {
    color: '#4caf7d',
    fontWeight: '700',
  },
  note: {
    color: '#444',
    fontSize: 11,
    marginTop: 18,
    textAlign: 'center',
  },
});
