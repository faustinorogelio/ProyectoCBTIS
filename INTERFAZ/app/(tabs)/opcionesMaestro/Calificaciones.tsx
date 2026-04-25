import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

export default function Calificaciones() {
  const [hasMounted, setHasMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [alumnos, setAlumnos] = useState<any[]>([]); // Estado para la lista real
  const params = useLocalSearchParams();

  const API_URL = "https://proyectocbtis-production.up.railway.app";

  // --- Recuperar Parámetros ---
  const numEmpleado = String(params.numEmpleado ?? params.id ?? '');
  const n = String(params.nombre ?? '');
  const ap = String(params.apellido ?? '');
  const materia = params.materia ? String(params.materia) : undefined;

  // --- Cargar Datos desde Railway ---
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

  // --- Función para actualizar nota localmente ---
  const handleEdit = (index: number, campo: string, valor: string) => {
    const nuevaLista = [...alumnos];
    nuevaLista[index][campo] = valor === "" ? 0 : parseFloat(valor);
    setAlumnos(nuevaLista);
  };

  // --- Función para GUARDAR en la base de datos ---
  const guardarCambios = async () => {
    try {
      const resp = await fetch(`${API_URL}/api/maestro/actualizar_nota`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alumnos }) // Enviamos toda la lista actualizada
      });
      if (resp.ok) Alert.alert("Éxito", "Calificaciones actualizadas");
    } catch (e) {
      Alert.alert("Error", "No se pudieron guardar los cambios");
    }
  };

  if (!hasMounted || loading) return (
    <View style={{ flex: 1, backgroundColor: '#0a0a0a', justifyContent: 'center' }}>
      <ActivityIndicator size="large" color="#9e2323" />
    </View>
  );

  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materia} params={params}>
      <ScrollView contentContainerStyle={styles.container}>
        
        <View style={styles.headerRow}>
          <Text style={styles.title}>📊 Calificaciones Reales</Text>
          <TouchableOpacity style={styles.saveBtn} onPress={guardarCambios}>
            <Text style={styles.saveBtnText}>GUARDAR 💾</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.table}>
          {/* Encabezado */}
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2, textAlign: 'left' }]}>Alumno</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P1</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P2</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P3</Text>
          </View>

          {/* Filas Dinámicas */}
          {alumnos.map((item, i) => (
            <View key={i} style={[styles.tableRow, i % 2 === 0 && styles.tableRowAlt]}>
              <Text style={[styles.tableCell, { flex: 2, textAlign: 'left', fontSize: 11 }]}>
                {item.nombre}
              </Text>
              
              {/* Inputs para calificar */}
              <TextInput
                style={styles.inputCell}
                keyboardType="numeric"
                defaultValue={String(item.p1)}
                onChangeText={(v) => handleEdit(i, 'p1', v)}
              />
              <TextInput
                style={styles.inputCell}
                keyboardType="numeric"
                defaultValue={String(item.p2)}
                onChangeText={(v) => handleEdit(i, 'p2', v)}
              />
              <TextInput
                style={styles.inputCell}
                keyboardType="numeric"
                defaultValue={String(item.p3)}
                onChangeText={(v) => handleEdit(i, 'p3', v)}
              />
            </View>
          ))}
        </View>

        <Text style={styles.note}>Los cambios se verán reflejados en la boleta del alumno.</Text>
      </ScrollView>
    </HamburgerMaestro>
  );
}

// --- Agregados a los estilos ---
const styles = StyleSheet.create({
  // ... tus estilos anteriores se mantienen igual ...
  container: { flexGrow: 1, backgroundColor: '#0a0a0a', padding: 20, paddingBottom: 60 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { color: '#9e2323', fontSize: 20, fontWeight: '700' },
  saveBtn: { backgroundColor: '#1a1a1a', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 6, borderWidth: 1, borderColor: '#9e2323' },
  saveBtnText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  table: { width: '100%', borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#1a1a1a' },
  tableHeader: { backgroundColor: '#9e2323' },
  tableHeaderText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  tableRow: { flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center' },
  tableRowAlt: { backgroundColor: '#111' },
  tableCell: { color: '#ccc', flex: 1, textAlign: 'center' },
  inputCell: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    color: '#fff',
    textAlign: 'center',
    marginHorizontal: 2,
    borderRadius: 4,
    fontSize: 14,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#333'
  },
  note: { color: '#333', fontSize: 11, marginTop: 18, textAlign: 'center' },
});