import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet,
  ScrollView, ActivityIndicator, TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerAlumno from '../../../components/HamburgerAlumno';

const BASE_URL = 'https://proyectocbtis-production.up.railway.app';

type Registro = {
  fecha:   string;
  estado:  'Presente' | 'Tardanza' | 'Ausente';
  hora:    string;
  materia: string;
};

function semanaActual() {
  const hoy    = new Date();
  const dia    = hoy.getDay();
  const lunes  = new Date(hoy);
  lunes.setDate(hoy.getDate() - (dia === 0 ? 6 : dia - 1));
  lunes.setHours(0, 0, 0, 0);
  const domingo = new Date(lunes);
  domingo.setDate(lunes.getDate() + 6);
  domingo.setHours(23, 59, 59, 999);
  return { lunes, domingo };
}

function parsearFecha(fechaStr: string): Date {
  return new Date(fechaStr);
}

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

  const [registros, setRegistros] = useState<Registro[]>([]);
  const [cargando, setCargando]   = useState(true);
  const [error, setError]         = useState('');
  const [pestana, setPestana]     = useState<'semana' | 'historial'>('semana');
  const [filtroMateria, setFiltroMateria] = useState<string>('Todas');

  useEffect(() => {
    if (!numControl) return;
    fetch(`${BASE_URL}/api/registros/${numControl}`)
      .then(res => { if (!res.ok) throw new Error(`Error ${res.status}`); return res.json(); })
      .then((data: Registro[]) => { setRegistros(data); setCargando(false); })
      .catch(() => { setError('No se pudieron cargar los registros.'); setCargando(false); });
  }, [numControl]);

  const { lunes, domingo } = semanaActual();

  const semana = registros
    .filter(r => { const f = parsearFecha(r.fecha); return f >= lunes && f <= domingo; })
    .sort((a, b) => {
      const diff = parsearFecha(b.fecha).getTime() - parsearFecha(a.fecha).getTime();
      if (diff !== 0) return diff;
      return b.hora.localeCompare(a.hora); // si misma fecha, hora más reciente arriba
    });

  const historial = registros
    .filter(r => { const f = parsearFecha(r.fecha); return f < lunes; })
    .sort((a, b) => {
      const diff = parsearFecha(b.fecha).getTime() - parsearFecha(a.fecha).getTime();
      if (diff !== 0) return diff;
      return b.hora.localeCompare(a.hora);
    });

  const lista = pestana === 'semana' ? semana : historial;

  const materias = ['Todas', ...Array.from(new Set(lista.map(r => r.materia)))];

  const listaFiltrada = filtroMateria === 'Todas'
    ? lista
    : lista.filter(r => r.materia === filtroMateria);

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

        {/* ── PESTAÑAS ── */}
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, pestana === 'semana' && styles.tabActive]}
            onPress={() => { setPestana('semana'); setFiltroMateria('Todas'); }}
          >
            <Text style={[styles.tabText, pestana === 'semana' && styles.tabTextActive]}>
              Esta semana
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, pestana === 'historial' && styles.tabActive]}
            onPress={() => { setPestana('historial'); setFiltroMateria('Todas'); }}
          >
            <Text style={[styles.tabText, pestana === 'historial' && styles.tabTextActive]}>
              Historial
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── FILTRO POR MATERIA ── */}
        {!cargando && materias.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filtroScroll}
            contentContainerStyle={styles.filtroContainer}
          >
            {materias.map(m => (
              <TouchableOpacity
                key={m}
                style={[styles.filtroChip, filtroMateria === m && styles.filtroChipActive]}
                onPress={() => setFiltroMateria(m)}
              >
                <Text style={[styles.filtroText, filtroMateria === m && styles.filtroTextActive]}>
                  {m}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* ── CONTENIDO ── */}
        {cargando && <ActivityIndicator color="#9e2323" style={{ marginTop: 30 }} />}
        {!cargando && error !== '' && <Text style={styles.errorText}>{error}</Text>}
        {!cargando && error === '' && listaFiltrada.length === 0 && (
          <Text style={styles.note}>
            {pestana === 'semana' ? 'No hay registros esta semana.' : 'No hay registros anteriores.'}
          </Text>
        )}

        {!cargando && listaFiltrada.map((item, i) => (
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
    flexGrow: 1, backgroundColor: '#000',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 60,
  },
  title: {
    color: '#9e2323', fontSize: 20, fontWeight: '700', marginBottom: 16,
  },
  tabs: {
    flexDirection: 'row', marginBottom: 16,
    borderRadius: 10, overflow: 'hidden',
    borderWidth: 1, borderColor: '#222',
  },
  tab: {
    flex: 1, paddingVertical: 10, alignItems: 'center',
    backgroundColor: '#111',
  },
  tabActive: { backgroundColor: '#9e2323' },
  tabText: { color: '#555', fontSize: 13, fontWeight: '600' },
  tabTextActive: { color: '#fff' },
  filtroScroll: { marginBottom: 16 },
  filtroContainer: { gap: 8, paddingRight: 8, alignItems: 'flex-start' },
  filtroChip: {
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 20, borderWidth: 1,
    borderColor: '#333', backgroundColor: '#111',
  },
  filtroChipActive: { backgroundColor: '#9e2323', borderColor: '#9e2323' },
  filtroText: { color: '#666', fontSize: 12, fontWeight: '600' },
  filtroTextActive: { color: '#fff' },
  recordItem: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', backgroundColor: '#111',
    borderRadius: 10, padding: 14, marginBottom: 8,
  },
  recordLeft: { flex: 1, flexDirection: 'column' },
  recordDate: { color: '#aaa', fontSize: 13 },
  recordMateria: { color: '#555', fontSize: 11, marginTop: 2 },
  recordStatus: {
    fontSize: 13, fontWeight: '700',
    paddingHorizontal: 10, paddingVertical: 3,
    borderRadius: 20, overflow: 'hidden', textAlign: 'center',
  },
  statusPresent: { color: '#4caf7d', backgroundColor: '#0d2e1a' },
  statusAbsent:  { color: '#e05555', backgroundColor: '#2e0d0d' },
  statusLate:    { color: '#f0b429', backgroundColor: '#2e200d' },
  recordTime: {
    color: '#666', fontSize: 12,
    flex: 0, textAlign: 'right', marginLeft: 8,
  },
  note: { color: '#444', fontSize: 11, marginTop: 18, textAlign: 'center' },
  errorText: { color: '#e05555', fontSize: 13, marginTop: 18, textAlign: 'center' },
});
