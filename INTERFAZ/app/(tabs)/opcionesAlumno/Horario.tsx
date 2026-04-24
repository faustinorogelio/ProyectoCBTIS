import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';

export default function Horario() {
  const router = useRouter();
  const dias = [
    { dia: 'Lunes', clases: ['Matemáticas 7:00–9:00', 'Física 9:00–11:00'] },
    { dia: 'Martes', clases: ['Programación 7:00–9:00', 'Inglés 11:00–13:00'] },
    { dia: 'Miércoles', clases: ['Historia 8:00–10:00', 'Matemáticas 10:00–12:00'] },
    { dia: 'Jueves', clases: ['Física 7:00–9:00', 'Programación 9:00–11:00'] },
    { dia: 'Viernes', clases: ['Inglés 7:00–9:00', 'Historia 9:00–11:00'] },
  ];

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
        <Text style={styles.backText}>← Volver</Text>
      </TouchableOpacity>
      <Text style={styles.tabTitle}>🕐 Horario de Clases</Text>

      {dias.map((item, i) => (
        <View key={i} style={styles.scheduleItem}>
          <Text style={styles.scheduleDay}>{item.dia}</Text>
          {item.clases.map((c, j) => (
            <Text key={j} style={styles.scheduleClass}>• {c}</Text>
          ))}
        </View>
      ))}
      <Text style={styles.tabNote}>* Horario de ejemplo informativo.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', paddingTop: 60, paddingHorizontal: 20 },
  backButton: { marginBottom: 20 },
  backText: { color: '#9e2323', fontWeight: 'bold' },
  tabTitle: { color: '#9e2323', fontSize: 24, fontWeight: '800', marginBottom: 20 },
  scheduleItem: { backgroundColor: '#111', borderRadius: 12, padding: 16, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: '#9e2323' },
  scheduleDay: { color: '#fff', fontWeight: 'bold', fontSize: 17, marginBottom: 8 },
  scheduleClass: { color: '#aaa', fontSize: 14, marginBottom: 4 },
  tabNote: { color: '#444', fontSize: 12, textAlign: 'center', marginVertical: 20 },
});