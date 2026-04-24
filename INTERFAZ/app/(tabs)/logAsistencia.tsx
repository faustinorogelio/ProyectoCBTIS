// app/asistencia.tsx
// app/logAsistencia.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

// Definimos la interfaz basada en los 4 campos de tu DB
interface Asistencia {
  id: number;
  fecha: string;
  entrada: string;
  salida: string;
}

export default function LogAsistencia() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const [logs, setLogs] = useState<Asistencia[]>([]);
  const [loading, setLoading] = useState(true);

  // Usamos el id o numControl que viene de los params
  const { nombre, apellido_paterno, numControl } = params;

  useEffect(() => {
    obtenerHistorial();
  }, []);

  const obtenerHistorial = async () => {
    try {
      // Llamamos a la nueva función optimizada en Railway
      const response = await fetch(`https://proyectocbtis-production.up.railway.app/api/historial/${numControl}`);
      const data = await response.json();
      
      // Si la respuesta es un array, lo guardamos
      if (Array.isArray(data)) {
        setLogs(data);
      }
    } catch (error) {
      console.error("Error al obtener logs:", error);
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }: { item: Asistencia }) => (
    
    <View style={styles.logCard}>
      <View style={styles.logHeader}>
        <Text style={styles.logFecha}>{item.fecha}</Text>
        <View style={styles.statusBadge}>
           <Text style={styles.statusText}>COMPLETO</Text>
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.timeContainer}>
          <Text style={styles.timeLabel}>ENTRADA</Text>
          <Text style={styles.timeValue}>{item.entrada}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.timeContainer}>
          <Text style={styles.timeLabel}>SALIDA</Text>
          <Text style={[styles.timeValue, item.salida === "--:--" && styles.pending]}>
            {item.salida}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Historial Escolar</Text>
        <Text style={styles.studentName}>{nombre} {apellido_paterno}</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#9e2323" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Sin registros de asistencia</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', paddingTop: 50 },
  header: { paddingHorizontal: 20, marginBottom: 25 },
  backButton: { marginBottom: 10 },
  backText: { color: '#9e2323', fontSize: 16, fontWeight: 'bold' },
  title: { color: '#fff', fontSize: 26, fontWeight: '800' },
  studentName: { color: '#888', fontSize: 14, marginTop: 4, textTransform: 'uppercase', letterSpacing: 1 },
  list: { paddingHorizontal: 20, paddingBottom: 40 },
  
  logCard: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 18,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#222',
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
    paddingBottom: 10,
  },
  logFecha: { color: '#fff', fontSize: 16, fontWeight: '600' },
  statusBadge: { backgroundColor: '#1a1a1a', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusText: { color: '#4caf7d', fontSize: 10, fontWeight: 'bold' },
  
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timeContainer: { flex: 1, alignItems: 'center' },
  divider: { width: 1, height: 30, backgroundColor: '#333' },
  timeLabel: { color: '#555', fontSize: 10, fontWeight: 'bold', marginBottom: 5 },
  timeValue: { color: '#fff', fontSize: 18, fontWeight: '700' },
  pending: { color: '#9e2323' }, // Resalta en guinda si no ha salido
  
  emptyContainer: { marginTop: 100, alignItems: 'center' },
  emptyText: { color: '#444', fontSize: 16 },
});