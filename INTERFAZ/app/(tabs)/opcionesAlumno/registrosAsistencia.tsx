import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerAlumno from '../../../components/HamburgerAlumno';

// ── Cambia esta URL por la de tu Railway si es necesario ──
const BASE_URL = '';   // vacío = misma URL base donde corre Flask

type Registro = {
  fecha:   string;
  estado:  'Presente' | 'Tardanza' | 'Ausente';
  hora:    string;
  materia: string;
};

export default function RegistrosAsistencia() {
  const params = useLocalSearchParams();

  const nombre           = (Array.isArray(params.nombre)           ? params.nombre[0]           : params.nombre)           || '';
  const apellido_paterno = (Array.isArray(params.apellido_paterno) ? params.apellido_paterno[0] : params.apellido_paterno) || '';
  const apellido_materno = (Array.isArray(params.apellido_materno) ? params.apellido_materno[0] : params.apellido_materno) || '';
  const numControl       = (Array.isArray(params.numControl)       ? params.numControl[0]       : params.numControl)       || '';
  const grupo            = (Array.isArray(params.grupo)            ? params.grupo[0]            : params.grupo)            || '';
  const nombreCompleto   = `${nombre} ${apellido_paterno} ${apellido_materno}`.trim();

  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
  ) as Record<string, string>;

  // ── Estado para los registros reales ──
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [cargando, setCargando]   = useState(true);
  const [error, setError]         = useState('');

  useEffect(() => {
    if (!numControl) return;

    fetch(`${BASE_URL}/api/registros/${numControl}`)
      .then(res => {
        if (!res.ok) throw new Error(`Error ${res.status}`);
        return res.json();
      })
      .then((data: Registro[]) => {
        setRegistros(data);
        setCargando(false);
      })
      .catch(err => {
        setError('No se pudieron cargar los registros.');
        setCargando(false);
        console.error(err);
      });
  }, [numControl]);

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

        {/* Cargando */}
        {cargando && (
          <ActivityIndicator color="#9e2323" style={{ marginTop: 30 }} />
        )}

        {/* Error */}
        {!cargando && error !== '' && (
          <Text style={styles.errorText}>{error}</Text>
        )}

        {/* Sin registros */}
        {!cargando && error === '' && registros.length === 0 && (
          <Text style={styles.note}>No hay registros de asistencia aún.</Text>
        )}

        {/* Lista real */}
        {!cargando && registros.map((item, i) => (
          <View key={i} style={styles.recordItem}>
            <View style={styles.recordLeft}>
              <Text style={styles.recordDate}>{item.fecha}</Text>
              <Text style={styles.recordMateria}>{item.materia}</Text>
            </View>
            <Text style={[styles.recordStatus, getStatusStyle(item.estado)]}>
              {item.estado}
            </Text>
            <Text style={styles.recordTime}>{item.hora}</Text>
          </View>
        ))}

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
  recordLeft: {
    flex: 1,
    flexDirection: 'column',
  },
  recordDate: {
    color: '#aaa',
    fontSize: 13,
  },
  recordMateria: {
    color: '#555',
    fontSize: 11,
    marginTop: 2,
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
    flex: 0,
    textAlign: 'right',
    marginLeft: 8,
  },
  note: {
    color: '#444',
    fontSize: 11,
    marginTop: 18,
    textAlign: 'center',
  },
  errorText: {
    color: '#e05555',
    fontSize: 13,
    marginTop: 18,
    textAlign: 'center',
  },
});