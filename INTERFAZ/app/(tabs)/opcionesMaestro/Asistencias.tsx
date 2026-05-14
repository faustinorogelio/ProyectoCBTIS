// ============================================================
// opcionesMaestro/Asistencias.tsx — CONECTADO AL API
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  ActivityIndicator, TouchableOpacity, Alert,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

const API = 'https://proyectocbtis-production.up.railway.app';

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

  // ── Estado ──
  const [todos, setTodos]           = useState<any[]>([]);
  const [materias, setMaterias]     = useState<string[]>([]);
  const [filtro, setFiltro]         = useState<string>('Todas');
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState('');
  const [editando, setEditando]     = useState(false);
  const [guardando, setGuardando]   = useState(false);

  useEffect(() => { setHasMounted(true); }, []);

  useEffect(() => {
    if (!hasMounted || !numEmpleado) return;

    const fetchAsistencias = async () => {
      try {
        const res  = await fetch(`${API}/api/maestro/asistencias_hoy/${numEmpleado}`);
        const data = await res.json();

        if (!res.ok) {
          setError(data.mensaje || 'Error al cargar asistencias.');
          return;
        }

        setTodos(data);

        // Extraer lista única de materias para el filtro
        const unicas = [...new Set<string>(data.map((a: any) => a.materia))];
        setMaterias(unicas);

        // Siempre seleccionar la primera materia por defecto
        if (unicas.length >= 1) setFiltro(unicas[0]);

      } catch {
        setError('No se pudo conectar al servidor.');
      } finally {
        setLoading(false);
      }
    };

    fetchAsistencias();
  }, [hasMounted, numEmpleado]);

  if (!hasMounted) return <View style={{ flex: 1, backgroundColor: '#0a0a0a' }} />;

  // ── Filtrar por materia seleccionada ──
  const asistencias = filtro === 'Todas' ? todos : todos.filter(a => a.materia === filtro);

  const presentes = asistencias.filter(a => a.estado === 'Presente').length;
  const ausentes  = asistencias.filter(a => a.estado === 'Ausente').length;
  const tardanzas = asistencias.filter(a => a.estado === 'Tardanza').length;

  const getStatusTextStyle = (estado: string) => {
    if (estado === 'Presente') return { color: '#4caf7d', fontWeight: '700' as const };
    if (estado === 'Ausente')  return { color: '#e05555', fontWeight: '700' as const };
    return { color: '#f0b429', fontWeight: '700' as const };
  };

  const getStatusStyle = (estado: string) => {
    if (estado === 'Presente') return styles.statusPresent;
    if (estado === 'Ausente')  return styles.statusAbsent;
    return styles.statusLate;
  };

  const ESTADOS = ['Presente', 'Tardanza', 'Ausente'];

  const toggleEstado = (index: number) => {
    const globalIndex = todos.findIndex((_, i) => {
      const lista = filtro === 'Todas' ? todos : todos.filter(a => a.materia === filtro);
      return lista[index] === todos[i];
    });
    const lista = filtro === 'Todas' ? todos : todos.filter(a => a.materia === filtro);
    const item = lista[index];
    const actualIdx = todos.indexOf(item);
    const currentIdx = ESTADOS.indexOf(item.estado);
    const nextEstado = ESTADOS[(currentIdx + 1) % ESTADOS.length];
    const nuevos = [...todos];
    nuevos[actualIdx] = { ...item, estado: nextEstado };
    setTodos(nuevos);
  };

  const guardarLista = async () => {
    setGuardando(true);
    try {
      const lista = filtro === 'Todas' ? todos : todos.filter(a => a.materia === filtro);
      const resp = await fetch(`${API}/api/maestro/pasar_lista`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alumnos: lista }),
      });
      if (resp.ok) {
        Alert.alert('✅ Guardado', 'Lista de asistencia guardada correctamente.');
        setEditando(false);
      } else {
        Alert.alert('Error', 'No se pudo guardar la lista.');
      }
    } catch {
      Alert.alert('Error', 'No se pudo conectar al servidor.');
    } finally {
      setGuardando(false);
    }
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

        <View style={styles.headerRow}>
          <Text style={styles.title}>📅  Asistencias – Hoy</Text>
          {!loading && !error && (
            editando ? (
              <TouchableOpacity
                style={[styles.btnAccion, styles.btnGuardar]}
                onPress={guardarLista}
                disabled={guardando}
              >
                <Text style={styles.btnAccionText}>{guardando ? 'Guardando...' : 'GUARDAR 💾'}</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.btnAccion, styles.btnPasarLista]}
                onPress={() => setEditando(true)}
              >
                <Text style={styles.btnAccionText}>PASAR LISTA ✏️</Text>
              </TouchableOpacity>
            )
          )}
        </View>

        {/* ── FILTRO POR MATERIA (solo si hay más de una) ── */}
        {materias.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filtroScroll}
            contentContainerStyle={styles.filtroContainer}
          >
            {materias.map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.filtroChip, filtro === m && styles.filtroChipActive]}
                onPress={() => setFiltro(m)}
              >
                <Text style={[styles.filtroText, filtro === m && styles.filtroTextActive]}>
                  {m}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {loading ? (
          <ActivityIndicator size="large" color="#9e2323" style={{ marginTop: 60 }} />
        ) : error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : (
          <>
            {/* ── RESUMEN ── */}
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

            {/* ── LISTA ── */}
            {asistencias.length === 0 ? (
              <Text style={styles.note}>No hay alumnos registrados para esta clase.</Text>
            ) : (
              asistencias.map((item, i) => (
                <View key={i} style={styles.attendanceItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.attendanceName}>{item.nombre}</Text>
                    {materias.length > 1 && (
                      <Text style={styles.attendanceMateria}>{item.materia}</Text>
                    )}
                  </View>
                  {editando ? (
                    <TouchableOpacity
                      style={[styles.attendanceStatus, getStatusStyle(item.estado), styles.toggleBtn]}
                      onPress={() => toggleEstado(i)}
                    >
                      <Text style={getStatusTextStyle(item.estado)}>{item.estado} ↕</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={[styles.attendanceStatus, getStatusStyle(item.estado)]}>
                      {item.estado}
                    </Text>
                  )}
                </View>
              ))
            )}
          </>
        )}

      </ScrollView>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  btnAccion: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
  },
  btnPasarLista: {
    backgroundColor: '#1a1a1a',
    borderColor: '#9e2323',
  },
  btnGuardar: {
    backgroundColor: '#9e2323',
    borderColor: '#9e2323',
  },
  btnAccionText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '900',
  },
  toggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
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
    marginBottom: 16,
  },
  filtroScroll: {
    marginBottom: 16,
  },
  filtroContainer: {
    gap: 8,
    paddingRight: 8,
    alignItems: 'flex-start',
  },
  filtroChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#111',
  },
  filtroChipActive: {
    backgroundColor: '#9e2323',
    borderColor: '#9e2323',
  },
  filtroText: {
    color: '#666',
    fontSize: 12,
    fontWeight: '600',
  },
  filtroTextActive: {
    color: '#fff',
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
  },
  attendanceMateria: {
    color: '#444',
    fontSize: 11,
    marginTop: 2,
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
  errorText: {
    color: '#e05555',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
  },
  note: {
    color: '#333',
    fontSize: 11,
    marginTop: 18,
    textAlign: 'center',
  },
});
