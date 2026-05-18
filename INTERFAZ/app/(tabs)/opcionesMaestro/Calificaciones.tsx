// ============================================================
// opcionesMaestro/Calificaciones.tsx — MODO DUAL CON SELECTOR
// ============================================================

import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TextInput, 
  TouchableOpacity, ActivityIndicator, Alert, useColorScheme,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

const API_URL = "https://proyectocbtis-production.up.railway.app";

const light = {
  bg:          '#FDFCFB',
  card:        '#FFFFFF',
  cardBorder:  '#E8E4E0',
  accent:      '#69152B',
  text:        '#2D2D2D',
  textMuted:   '#6B6B6B',
  inputBg:     '#F0EDEB',
  inputBorder: '#D4C8C0',
  rowAlt:      '#F9F7F5',
  chipBg:      '#F0EDEB',
  chipBorder:  '#D4C8C0',
};

const dark = {
  bg:          '#0a0a0a',
  card:        '#111111',
  cardBorder:  '#222222',
  accent:      '#9e2323',
  text:        '#FFFFFF',
  textMuted:   '#AAAAAA',
  inputBg:     '#1a1a1a',
  inputBorder: '#333333',
  rowAlt:      '#111111',
  chipBg:      '#111111',
  chipBorder:  '#333333',
};

interface Alumno {
  estudiante_id: number;
  no_control: string;
  nombre: string;
  p1: string;
  p2: string;
  p3: string;
  calificaciones_id: number | null;
}

interface Clase {
  clase_id: number;
  materia: string;
  grupo_nombre: string;
  aula: string;
  alumnos: Alumno[];
}

export default function Calificaciones() {
  const [hasMounted, setHasMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  
  const [clases, setClases] = useState<Clase[]>([]);
  const [claseSeleccionadaId, setClaseSeleccionadaId] = useState<number | null>(null);
  const [alumnosFiltrados, setAlumnosFiltrados] = useState<Alumno[]>([]);
  
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;
  const params = useLocalSearchParams();

  const numEmpleado = String(params.numEmpleado ?? params.id ?? '');
  const n = String(params.nombre ?? '');
  const ap = String(params.apellido ?? '');
  const materiaParam = params.materia ? String(params.materia) : undefined;

  useEffect(() => {
    setHasMounted(true);
    const cargarEstructuraMaestro = async () => {
      try {
        const resp = await fetch(`${API_URL}/api/maestro/grupos/${numEmpleado}`);
        const data = await resp.json();
        
        if (resp.ok && data.length > 0) {
          setClases(data);
          
          let claseInicial = data[0];
          if (materiaParam) {
            const encontrada = data.find((c: Clase) => c.materia.toLowerCase() === materiaParam.toLowerCase());
            if (encontrada) claseInicial = encontrada;
          }
          
          setClaseSeleccionadaId(claseInicial.clase_id);
          setAlumnosFiltrados(claseInicial.alumnos);
        } else {
          Alert.alert("Aviso", "No tienes materias asignadas vigentes.");
        }
      } catch (e) {
        Alert.alert("Error", "No se pudo conectar con el servidor");
      } finally {
        setLoading(false);
      }
    };

    if (numEmpleado) cargarEstructuraMaestro();
  }, [numEmpleado]);

  const handleCambioMateria = (claseId: number) => {
    setClaseSeleccionadaId(claseId);
    const claseEncontrada = clases.find(c => c.clase_id === claseId);
    if (claseEncontrada) setAlumnosFiltrados(claseEncontrada.alumnos);
  };

  const handleEdit = (index: number, campo: string, valor: string) => {
    // Solo permitir números entre 0 y 10
    if (valor !== '' && (isNaN(Number(valor)) || Number(valor) < 0 || Number(valor) > 10)) return;
    const nuevaLista = [...alumnosFiltrados];
    nuevaLista[index][campo as 'p1' | 'p2' | 'p3'] = valor;
    setAlumnosFiltrados(nuevaLista);
  };

  const guardarCambios = async () => {
    if (alumnosFiltrados.length === 0) return;
    try {
      setGuardando(true);
      const payload = {
        maestro_id: numEmpleado,
        alumnos: alumnosFiltrados.map(al => ({
          calificaciones_id: al.calificaciones_id,
          estudiante_id:     al.estudiante_id,
          clase_id:          claseSeleccionadaId,
          p1: Math.min(10, Math.max(0, parseFloat(al.p1) || 0)),
          p2: Math.min(10, Math.max(0, parseFloat(al.p2) || 0)),
          p3: Math.min(10, Math.max(0, parseFloat(al.p3) || 0)),
        }))
      };
      const resp = await fetch(`${API_URL}/api/maestro/actualizar_nota`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (resp.ok) {
        Alert.alert("Éxito", "Calificaciones actualizadas");
        setClases(prev => prev.map(c => 
          c.clase_id === claseSeleccionadaId ? { ...c, alumnos: alumnosFiltrados } : c
        ));
      } else {
        Alert.alert("Error", "El servidor no pudo procesar la actualización");
      }
    } catch (e) {
      Alert.alert("Error", "No se pudieron guardar los cambios");
    } finally {
      setGuardando(false);
    }
  };

  if (!hasMounted || loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}>
      <ActivityIndicator size="large" color={C.accent} />
    </View>
  );

  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materiaParam} params={params}>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>
        
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: C.accent }]}>📊 Calificaciones</Text>
          <TouchableOpacity 
            style={[styles.saveBtn, { backgroundColor: C.card, borderColor: C.accent }, guardando && { opacity: 0.5 }]} 
            onPress={guardarCambios}
            disabled={guardando}
          >
            <Text style={[styles.saveBtnText, { color: C.accent }]}>
              {guardando ? "GUARDANDO..." : "GUARDAR 💾"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ─── CHIPS DE MATERIA ─── */}
        {clases.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipScroll}
            contentContainerStyle={styles.chipContainer}
          >
            {clases.map((clase) => {
              const activa = clase.clase_id === claseSeleccionadaId;
              return (
                <TouchableOpacity
                  key={clase.clase_id}
                  style={[
                    styles.chip,
                    { backgroundColor: C.chipBg, borderColor: C.chipBorder },
                    activa && { backgroundColor: C.accent, borderColor: C.accent },
                  ]}
                  onPress={() => handleCambioMateria(clase.clase_id)}
                >
                  <Text style={[styles.chipText, { color: C.textMuted }, activa && { color: '#fff' }]}>
                    {clase.materia}
                  </Text>
                  <Text style={[styles.chipSub, { color: C.textMuted }, activa && { color: 'rgba(255,255,255,0.7)' }]}>
                    Grp: {clase.grupo_nombre}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* ─── TABLA ─── */}
        <View style={[styles.table, { borderColor: C.cardBorder }]}>
          <View style={[styles.tableRow, { backgroundColor: C.accent }]}>
            <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2.5, textAlign: 'left' }]}>Alumno</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P1</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P2</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P3</Text>
          </View>

          {alumnosFiltrados.map((item, i) => (
            <View key={item.no_control || i} style={[styles.tableRow, { backgroundColor: i % 2 === 0 ? C.bg : C.rowAlt }]}>
              <Text style={[styles.tableCell, { flex: 2.5, textAlign: 'left', color: C.text, fontSize: 11 }]} numberOfLines={1}>
                {item.nombre}
              </Text>
              {['p1', 'p2', 'p3'].map((parcial) => (
                <TextInput
                  key={parcial}
                  style={[styles.inputCell, { backgroundColor: C.inputBg, color: C.text, borderColor: C.inputBorder }]}
                  keyboardType="numeric"
                  maxLength={4}
                  value={String(item[parcial as 'p1' | 'p2' | 'p3'] ?? '0')}
                  onChangeText={(v) => handleEdit(i, parcial, v)}
                />
              ))}
            </View>
          ))}
        </View>

        <Text style={[styles.note, { color: C.textMuted }]}>
          Los cambios se verán reflejados en la boleta del alumno al guardar.
        </Text>
      </ScrollView>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  container:       { flexGrow: 0, padding: 20, paddingBottom: 60 },
  headerRow:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title:           { fontSize: 20, fontWeight: '800' },
  saveBtn:         { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8, borderWidth: 1.5 },
  saveBtnText:     { fontSize: 11, fontWeight: '900' },
  chipScroll:      { marginBottom: 20 },
  chipContainer:   { gap: 8, paddingRight: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1,
    alignItems: 'center',
  },
  chipText:        { fontSize: 13, fontWeight: '700' },
  chipSub:         { fontSize: 10, marginTop: 2 },
  table:           { width: '100%', borderRadius: 12, overflow: 'hidden', borderWidth: 1 },
  tableHeaderText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  tableRow:        { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 12, alignItems: 'center' },
  tableCell:       { flex: 1, textAlign: 'center' },
  inputCell: {
    flex: 1, textAlign: 'center', marginHorizontal: 3,
    borderRadius: 6, fontSize: 14, paddingVertical: 6,
    borderWidth: 1, fontWeight: '600',
  },
  note: { fontSize: 11, marginTop: 18, textAlign: 'center', fontStyle: 'italic' },
});
