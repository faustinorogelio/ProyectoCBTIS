import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  ActivityIndicator, TouchableOpacity, useColorScheme,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerAlumno from '../../../components/HamburgerAlumno';

const BASE_URL = 'https://proyectocbtis-production.up.railway.app';

const light = {
  bg:              '#FDFCFB',
  title:           '#69152B',
  tabBg:           '#F5F0EE',
  tabBorder:       '#E8E4E0',
  tabActiveBg:     '#69152B',
  tabText:         '#6B6B6B',
  tabTextActive:   '#FFFFFF',
  chipBg:          '#FFFFFF',
  chipBorder:      '#E8E4E0',
  chipActiveBg:    '#69152B',
  chipText:        '#6B6B6B',
  chipTextActive:  '#FFFFFF',
  recordBg:        '#FFFFFF',
  recordBorder:    '#E8E4E0',
  recordDate:      '#2D2D2D',
  recordMateria:   '#6B6B6B',
  recordTime:      '#B0A8A0',
  note:            '#B0A8A0',
  error:           '#e05555',
};
const dark = {
  bg:              '#000000',
  title:           '#9e2323',
  tabBg:           '#111111',
  tabBorder:       '#222222',
  tabActiveBg:     '#9e2323',
  tabText:         '#555555',
  tabTextActive:   '#ffffff',
  chipBg:          '#111111',
  chipBorder:      '#333333',
  chipActiveBg:    '#9e2323',
  chipText:        '#666666',
  chipTextActive:  '#ffffff',
  recordBg:        '#111111',
  recordBorder:    '#111111',
  recordDate:      '#aaaaaa',
  recordMateria:   '#555555',
  recordTime:      '#666666',
  note:            '#444444',
  error:           '#e05555',
};

type Registro = {
  fecha:       string;
  estado:      'Presente' | 'Tardanza' | 'Ausente';
  hora:        string;
  materia:     string;
  total_horas: number;
};

function semanaActual() {
  const hoy = new Date();
  const dia = hoy.getDay();
  const lunes = new Date(hoy);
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
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;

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

  // ── Porcentaje por materia basado en total_horas del profesor ──
  const materiasUnicas = Array.from(new Set(registros.map(r => r.materia)));
  const porcentajes = materiasUnicas.map(mat => {
    const regs       = registros.filter(r => r.materia === mat);
    const totalHoras = regs[0]?.total_horas ?? 0;
    const ausentes   = regs.filter(r => r.estado === 'Ausente').length;
    const pct        = totalHoras > 0
      ? Math.max(0, Math.round(((totalHoras - ausentes) / totalHoras) * 100))
      : null; // null = sin horas configuradas
    return { materia: mat, pct, ausentes, totalHoras };
  });
  const semana = registros
    .filter(r => { const f = parsearFecha(r.fecha); return f >= lunes && f <= domingo; })
    .sort((a, b) => {
      const diff = parsearFecha(b.fecha).getTime() - parsearFecha(a.fecha).getTime();
      if (diff !== 0) return diff;
      return b.hora.localeCompare(a.hora);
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
  const listaFiltrada = filtroMateria === 'Todas' ? lista : lista.filter(r => r.materia === filtroMateria);

  const getStatusStyle = (estado: string) => {
    if (estado === 'Presente') return styles.statusPresent;
    if (estado === 'Ausente')  return styles.statusAbsent;
    return styles.statusLate;
  };

  return (
    <HamburgerAlumno nombre={nombre} nombreCompleto={nombreCompleto} numControl={numControl} grupo={grupo} params={flatParams}>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>
        <Text style={[styles.title, { color: C.title }]}>Registros de Asistencia</Text>

        {/* ── PORCENTAJES POR MATERIA ── */}
        {!cargando && porcentajes.length > 0 && (
          <>
            <Text style={[styles.seccion, { color: C.recordMateria }]}>Porcentaje de asistencia</Text>
            {porcentajes.map((p, i) => {
              if (p.pct === null) return (
                <View key={i} style={[styles.pctCard, { backgroundColor: C.recordBg, borderColor: C.recordBorder }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.pctMateria, { color: C.recordDate }]}>{p.materia}</Text>
                    <Text style={[styles.pctDetalle, { color: C.recordMateria }]}>Sin horas configuradas</Text>
                  </View>
                  <View style={[styles.pctBadge, { backgroundColor: '#1a1a1a' }]}>
                    <Text style={[styles.pctNum, { color: '#555' }]}>--</Text>
                  </View>
                </View>
              );
              const color    = p.pct >= 80 ? '#4caf7d' : p.pct >= 70 ? '#f0b429' : '#e05555';
              const bgColor  = p.pct >= 80 ? '#0d2e1a' : p.pct >= 70 ? '#2e200d' : '#2e0d0d';
              const etiqueta = p.pct >= 80 ? '✓ Al corriente' : p.pct >= 70 ? '⚠ En riesgo' : '✗ NP';
              return (
                <View key={i} style={[styles.pctCard, { backgroundColor: C.recordBg, borderColor: C.recordBorder }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.pctMateria, { color: C.recordDate }]}>{p.materia}</Text>
                    <Text style={[styles.pctDetalle, { color: C.recordMateria }]}>{p.ausentes} faltas de {p.totalHoras}h · {etiqueta}</Text>
                  </View>
                  <View style={[styles.pctBadge, { backgroundColor: bgColor }]}>
                    <Text style={[styles.pctNum, { color }]}>{p.pct}%</Text>
                  </View>
                </View>
              );
            })}
          </>
        )}

        <View style={[styles.tabs, { borderColor: C.tabBorder }]}>
          <TouchableOpacity
            style={[styles.tab, { backgroundColor: C.tabBg }, pestana === 'semana' && { backgroundColor: C.tabActiveBg }]}
            onPress={() => { setPestana('semana'); setFiltroMateria('Todas'); }}
          >
            <Text style={[styles.tabText, { color: C.tabText }, pestana === 'semana' && { color: C.tabTextActive }]}>Esta semana</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, { backgroundColor: C.tabBg }, pestana === 'historial' && { backgroundColor: C.tabActiveBg }]}
            onPress={() => { setPestana('historial'); setFiltroMateria('Todas'); }}
          >
            <Text style={[styles.tabText, { color: C.tabText }, pestana === 'historial' && { color: C.tabTextActive }]}>Historial</Text>
          </TouchableOpacity>
        </View>

        {!cargando && materias.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtroScroll} contentContainerStyle={styles.filtroContainer}>
            {materias.map(m => (
              <TouchableOpacity
                key={m}
                style={[styles.filtroChip, { backgroundColor: C.chipBg, borderColor: C.chipBorder }, filtroMateria === m && { backgroundColor: C.chipActiveBg, borderColor: C.chipActiveBg }]}
                onPress={() => setFiltroMateria(m)}
              >
                <Text style={[styles.filtroText, { color: C.chipText }, filtroMateria === m && { color: C.chipTextActive }]}>{m}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {cargando && <ActivityIndicator color="#9e2323" style={{ marginTop: 30 }} />}
        {!cargando && error !== '' && <Text style={[styles.errorText, { color: C.error }]}>{error}</Text>}
        {!cargando && error === '' && listaFiltrada.length === 0 && (
          <Text style={[styles.note, { color: C.note }]}>
            {pestana === 'semana' ? 'No hay registros esta semana.' : 'No hay registros anteriores.'}
          </Text>
        )}

        {!cargando && listaFiltrada.map((item, i) => (
          <View key={i} style={[styles.recordItem, { backgroundColor: C.recordBg, borderColor: C.recordBorder }]}>
            <View style={styles.recordLeft}>
              <Text style={[styles.recordDate, { color: C.recordDate }]}>{item.fecha}</Text>
              <Text style={[styles.recordMateria, { color: C.recordMateria }]}>{item.materia}</Text>
            </View>
            <Text style={[styles.recordStatus, getStatusStyle(item.estado)]}>{item.estado}</Text>
            <Text style={[styles.recordTime, { color: C.recordTime }]}>{item.hora}</Text>
          </View>
        ))}
      </ScrollView>
    </HamburgerAlumno>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 0, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 60 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  seccion: { fontSize: 12, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 },
  pctCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, padding: 14, marginBottom: 8, borderWidth: 1 },
  pctMateria: { fontSize: 14, fontWeight: '700' },
  pctDetalle: { fontSize: 11, marginTop: 2 },
  pctBadge: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  pctNum: { fontSize: 18, fontWeight: '900' },
  tabs: { flexDirection: 'row', marginBottom: 16, borderRadius: 10, overflow: 'hidden', borderWidth: 1 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  tabText: { fontSize: 13, fontWeight: '600' },
  filtroScroll: { marginBottom: 16 },
  filtroContainer: { gap: 8, paddingRight: 8, alignItems: 'flex-start' },
  filtroChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  filtroText: { fontSize: 12, fontWeight: '600' },
  recordItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderRadius: 10, padding: 14, marginBottom: 8, borderWidth: 1 },
  recordLeft: { flex: 1, flexDirection: 'column' },
  recordDate: { fontSize: 13 },
  recordMateria: { fontSize: 11, marginTop: 2 },
  recordStatus: { fontSize: 13, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, overflow: 'hidden', textAlign: 'center' },
  statusPresent: { color: '#4caf7d', backgroundColor: '#0d2e1a' },
  statusAbsent:  { color: '#e05555', backgroundColor: '#2e0d0d' },
  statusLate:    { color: '#f0b429', backgroundColor: '#2e200d' },
  recordTime: { fontSize: 12, flex: 0, textAlign: 'right', marginLeft: 8 },
  note: { fontSize: 11, marginTop: 18, textAlign: 'center' },
  errorText: { fontSize: 13, marginTop: 18, textAlign: 'center' },
});