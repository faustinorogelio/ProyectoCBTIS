import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function Boleta() {
  const { nombre, apellido_paterno } = useLocalSearchParams();
  const router = useRouter();

  const calificaciones = [
    { materia: 'Matemáticas', cal: '9.5' },
    { materia: 'Física', cal: '8.8' },
    { materia: 'Programación', cal: '10.0' },
    { materia: 'Inglés', cal: '9.2' },
    { materia: 'Historia', cal: '8.5' },
  ];

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
        <Text style={styles.backText}>← Volver al Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.tabTitle}>📋 Boleta de Calificaciones</Text>
      <Text style={styles.studentName}>{nombre} {apellido_paterno}</Text>

      <View style={styles.table}>
        <View style={[styles.tableRow, styles.tableHeader]}>
          <Text style={[styles.tableCell, styles.tableHeaderText]}>Materia</Text>
          <Text style={[styles.tableCell, styles.tableHeaderText]}>Calificación</Text>
        </View>
        {calificaciones.map((item, i) => (
          <View key={i} style={[styles.tableRow, i % 2 === 0 && styles.tableRowAlt]}>
            <Text style={styles.tableCell}>{item.materia}</Text>
            <Text style={[styles.tableCell, styles.calText]}>{item.cal}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.tabNote}>* Datos de ejemplo. Próximamente conectado al sistema.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', paddingTop: 60, paddingHorizontal: 20 },
  backButton: { marginBottom: 20 },
  backText: { color: '#9e2323', fontSize: 16, fontWeight: 'bold' },
  tabTitle: { color: '#9e2323', fontSize: 24, fontWeight: '800', marginBottom: 5 },
  studentName: { color: '#666', fontSize: 14, marginBottom: 25, textTransform: 'uppercase' },
  table: { width: '100%', borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#222' },
  tableHeader: { backgroundColor: '#9e2323', paddingVertical: 12 },
  tableHeaderText: { color: '#fff', fontWeight: '700', textAlign: 'center' },
  tableRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 15, paddingHorizontal: 16 },
  tableRowAlt: { backgroundColor: '#111' },
  tableCell: { color: '#ccc', fontSize: 15, flex: 1, textAlign: 'center' },
  calText: { color: '#4caf7d', fontWeight: 'bold' },
  tabNote: { color: '#444', fontSize: 12, marginTop: 20, textAlign: 'center' },
});