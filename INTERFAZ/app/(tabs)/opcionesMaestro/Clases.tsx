// ============================================================
// opcionesMaestro/Clases.tsx
// ============================================================
// Pantalla de clases del maestro.
// Usa HamburgerMaestro para el menú lateral.
// ============================================================

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

export default function Clases() {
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

  // ── Aquí va tu lógica real de fetch de clases ──
  // const [clases, setClases] = useState([]);
  // useEffect(() => { fetch(...).then(...) }, []);

  const clases = [
    { grupo: '3°A', materia: materia ?? 'Programación', horario: 'Lun–Mié–Vie  7:00–9:00',  salon: 'Aula 12'       },
    { grupo: '3°B', materia: materia ?? 'Programación', horario: 'Mar–Jue       7:00–9:00',  salon: 'Aula 12'       },
    { grupo: '4°A', materia: materia ?? 'Programación', horario: 'Lun–Mié       9:00–11:00', salon: 'Lab. Cómputo'  },
    { grupo: '4°B', materia: materia ?? 'Programación', horario: 'Mar–Jue       9:00–11:00', salon: 'Lab. Cómputo'  },
    { grupo: '5°A', materia: materia ?? 'Programación', horario: 'Vie           7:00–10:00', salon: 'Aula 15'       },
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

        <Text style={styles.title}>📚  Mis Clases</Text>

        {/* ── TARJETAS DE GRUPOS ──
            Reemplaza `clases` con tus datos reales del API */}
        {clases.map((item, i) => (
          <View key={i} style={styles.classCard}>
            <View style={styles.classCardTop}>
              <Text style={styles.classGroup}>{item.grupo}</Text>
              <Text style={styles.classSalon}>{item.salon}</Text>
            </View>
            <Text style={styles.classMateria}>{item.materia}</Text>
            <Text style={styles.classHorario}>🕐 {item.horario}</Text>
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
  classCard: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#9e2323',
  },
  classCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  classGroup: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
  },
  classSalon: {
    color: '#555',
    fontSize: 12,
  },
  classMateria: {
    color: '#9e2323',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  classHorario: {
    color: '#777',
    fontSize: 12,
  },
  note: {
    color: '#333',
    fontSize: 11,
    marginTop: 18,
    textAlign: 'center',
  },
});
