import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';

export default function Registros() {
  const router = useRouter();
  const datos = [
    { fecha: '14 Abr 2026', estado: 'Presente', hora: '7:02 AM' },
    { fecha: '13 Abr 2026', estado: 'Presente', hora: '7:15 AM' },
    { fecha: '10 Abr 2026', estado: 'Ausente', hora: '---' },
    { fecha: '09 Abr 2026', estado: 'Presente', hora: '6:58 AM' },
    { fecha: '08 Abr 2026', estado: 'Tardanza', hora: '7:45 AM' },
  ];

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
        <Text style={styles.backText}>← Volver</Text>
      </TouchableOpacity>
      <Text style={styles.tabTitle}>📅 Historial de Faltas</Text>

      {datos.map((item, i) => (
        <View key={i} style={styles.recordItem}>
          <Text style={styles.recordDate}>{item.fecha}</Text>
          <Text style={[styles.recordStatus, 
            item.estado === 'Presente' ? styles.statusPresent : 
            item.estado === 'Ausente' ? styles.statusAbsent : styles.statusLate]}>
            {item.estado}
          </Text>
          <Text style={styles.recordTime}>{item.hora}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', paddingTop: 60, paddingHorizontal: 20 },
  backButton: { marginBottom: 20 },
  backText: { color: '#9e2323', fontWeight: 'bold' },
  tabTitle: { color: '#9e2323', fontSize: 24, fontWeight: '800', marginBottom: 20 },
  recordItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#111', padding: 16, borderRadius: 12, marginBottom: 10 },
  recordDate: { color: '#fff', fontSize: 14, flex: 1 },
  recordStatus: { fontSize: 12, fontWeight: 'bold', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, overflow: 'hidden' },
  statusPresent: { color: '#4caf7d', backgroundColor: '#0d2e1a' },
  statusAbsent: { color: '#e05555', backgroundColor: '#2e0d0d' },
  statusLate: { color: '#f0b429', backgroundColor: '#2e200d' },
  recordTime: { color: '#555', fontSize: 12, flex: 1, textAlign: 'right' },
});