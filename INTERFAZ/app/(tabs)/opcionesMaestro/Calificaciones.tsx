// ============================================================
// opcionesMaestro/Calificaciones.tsx — MODO DUAL (LIGHT/DARK)
// ============================================================

import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TextInput, 
  TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';
import { useAppColorScheme } from '../../../hooks/useAppColorScheme';
const API_URL = "https://proyectocbtis-production.up.railway.app";

// ─── PALETAS DE COLORES ──────────────────────────────────────
const light = {
  bg:              '#FDFCFB',
  card:            '#FFFFFF',
  cardBorder:      '#E8E4E0',
  accent:          '#69152B', // Guinda institucional
  text:            '#2D2D2D',
  textMuted:       '#6B6B6B',
  inputBg:         '#F0EDEB',
  inputBorder:     '#D4C8C0',
  rowAlt:          '#F9F7F5',
};

const dark = {
  bg:              '#0a0a0a',
  card:            '#111111',
  cardBorder:      '#222222',
  accent:          '#9e2323', // Rojo vibrante
  text:            '#FFFFFF',
  textMuted:       '#AAAAAA',
  inputBg:         '#1a1a1a',
  inputBorder:     '#333333',
  rowAlt:          '#111111',
};

export default function Calificaciones() {
  const [hasMounted, setHasMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [alumnos, setAlumnos] = useState<any[]>([]);
  
  const scheme = useAppColorScheme();
  const C = scheme === 'dark' ? dark : light;
  const params = useLocalSearchParams();

  const numEmpleado = String(params.numEmpleado ?? params.id ?? '');
  const n = String(params.nombre ?? '');
  const ap = String(params.apellido ?? '');
  const materia = params.materia ? String(params.materia) : undefined;

  useEffect(() => {
    setHasMounted(true);
    const cargarAlumnos = async () => {
      try {
        const resp = await fetch(`${API_URL}/api/maestro/calificaciones/${numEmpleado}`);
        const data = await resp.json();
        setAlumnos(data);
      } catch (e) {
        Alert.alert("Error", "No se pudo conectar con el servidor");
      } finally {
        setLoading(false);
      }
    };
    if (numEmpleado) cargarAlumnos();
  }, [numEmpleado]);

  const handleEdit = (index: number, campo: string, valor: string) => {
    const nuevaLista = [...alumnos];
    nuevaLista[index][campo] = valor === "" ? 0 : parseFloat(valor);
    setAlumnos(nuevaLista);
  };

  const guardarCambios = async () => {
    try {
      const resp = await fetch(`${API_URL}/api/maestro/actualizar_nota`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alumnos })
      });
      if (resp.ok) Alert.alert("Éxito", "Calificaciones actualizadas");
    } catch (e) {
      Alert.alert("Error", "No se pudieron guardar los cambios");
    }
  };

  if (!hasMounted || loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}>
      <ActivityIndicator size="large" color={C.accent} />
    </View>
  );

  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materia} params={params}>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>
        
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: C.accent }]}>📊 Calificaciones</Text>
          <TouchableOpacity 
            style={[styles.saveBtn, { backgroundColor: C.card, borderColor: C.accent }]} 
            onPress={guardarCambios}
          >
            <Text style={[styles.saveBtnText, { color: C.accent }]}>GUARDAR 💾</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.table, { borderColor: C.cardBorder }]}>
          {/* Encabezado */}
          <View style={[styles.tableRow, { backgroundColor: C.accent }]}>
            <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2.5, textAlign: 'left' }]}>Alumno</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P1</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P2</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P3</Text>
          </View>

          {/* Filas Dinámicas */}
          {alumnos.map((item, i) => (
            <View key={i} style={[styles.tableRow, { backgroundColor: i % 2 === 0 ? C.bg : C.rowAlt }]}>
              <Text style={[styles.tableCell, { flex: 2.5, textAlign: 'left', color: C.text, fontSize: 11 }]} numberOfLines={1}>
                {item.nombre}
              </Text>
              
              {['p1', 'p2', 'p3'].map((parcial) => (
                <TextInput
                  key={parcial}
                  style={[styles.inputCell, { 
                    backgroundColor: C.inputBg, 
                    color: C.text, 
                    borderColor: C.inputBorder 
                  }]}
                  keyboardType="numeric"
                  defaultValue={String(item[parcial])}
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
  container: { flexGrow: 1, padding: 20, paddingBottom: 60 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 20, fontWeight: '800' },
  saveBtn: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8, borderWidth: 1.5 },
  saveBtnText: { fontSize: 11, fontWeight: '900' },
  table: { width: '100%', borderRadius: 12, overflow: 'hidden', borderWidth: 1 },
  tableHeaderText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  tableRow: { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 12, alignItems: 'center' },
  tableCell: { flex: 1, textAlign: 'center' },
  inputCell: {
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 3,
    borderRadius: 6,
    fontSize: 14,
    paddingVertical: 6,
    borderWidth: 1,
    fontWeight: '600'
  },
  note: { fontSize: 11, marginTop: 18, textAlign: 'center', fontStyle: 'italic' },
});