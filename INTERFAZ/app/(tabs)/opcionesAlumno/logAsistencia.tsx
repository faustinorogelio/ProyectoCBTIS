// ============================================================
// opcionesAlumno/logAsistencia.tsx   (antes: "Entrada")
// ============================================================
// Pantalla para registrar entrada del alumno.
// Usa HamburgerAlumno para el menú lateral.
// ============================================================

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerAlumno from '../../../components/HamburgerAlumno';

export default function LogAsistencia() {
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

  // ── Aquí va tu lógica real de registro de entrada ──
  // const registrarEntrada = async () => { fetch(...) }

  return (
    <HamburgerAlumno
      nombre={nombre}
      nombreCompleto={nombreCompleto}
      numControl={numControl}
      grupo={grupo}
      params={flatParams}
    >
      <ScrollView contentContainerStyle={styles.container}>

        <Text style={styles.title}>Registrar Entrada</Text>
        <Text style={styles.subtitle}>
          Confirma tu asistencia de hoy
        </Text>

        {/* ── BOTÓN / CONTENIDO DE ENTRADA ──
            Reemplaza con tu lógica real del API */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Alumno</Text>
          <Text style={styles.cardValue}>{nombreCompleto}</Text>
          <Text style={styles.cardLabel}>No. Control</Text>
          <Text style={styles.cardValue}>{numControl}</Text>
          <Text style={styles.cardLabel}>Grupo</Text>
          <Text style={styles.cardValue}>{grupo}</Text>
        </View>

        <TouchableOpacity
          style={styles.entradaButton}
          onPress={() => {
            // TODO: llamar al endpoint de registro de entrada
            console.log('Registrando entrada de:', numControl);
          }}
        >
          <Text style={styles.entradaButtonText}>✅  Registrar Entrada</Text>
        </TouchableOpacity>

        <Text style={styles.note}>* Conecta tu API en el onPress del botón</Text>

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
    alignItems: 'center',
  },
  title: {
    color: '#9e2323',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 6,
    alignSelf: 'flex-start',
  },
  subtitle: {
    color: '#666',
    fontSize: 13,
    marginBottom: 24,
    alignSelf: 'flex-start',
  },
  card: {
    width: '100%',
    backgroundColor: '#111',
    borderRadius: 15,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#9e2323',
    marginBottom: 32,
    gap: 6,
  },
  cardLabel: {
    color: '#555',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  cardValue: {
    color: '#fff',
    fontSize: 15,
  },
  entradaButton: {
    backgroundColor: '#9e2323',
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 30,
  },
  entradaButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  note: {
    color: '#444',
    fontSize: 11,
    marginTop: 24,
    textAlign: 'center',
  },
});
