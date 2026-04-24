// app/asistencia.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';

export default function AsistenciaScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📊 Resumen de Asistencia</Text>
      
      <View style={styles.card}>
        <Text style={styles.info}>Aquí va la lógica detallada de asistencias.</Text>
      </View>

      <TouchableOpacity 
        style={styles.backButton} 
        onPress={() => router.back()}
      >
        <Text style={styles.backText}>Volver al Dashboard</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 20, justifyContent: 'center' },
  title: { color: '#9e2323', fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  card: { backgroundColor: '#111', padding: 20, borderRadius: 15, borderLeftWidth: 4, borderLeftColor: '#9e2323' },
  info: { color: '#fff' },
  backButton: { marginTop: 30, alignSelf: 'center' },
  backText: { color: '#9e2323', fontWeight: 'bold' }
});