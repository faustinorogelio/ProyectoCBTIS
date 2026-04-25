// app/(tabs)/opcionesAlumno/logAsistencia.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerAlumno from '../../../components/HamburgerAlumno';

// Interfaz basada en los 4 campos de la DB
interface Registro {
  id: number;
  fecha: string;
  entrada: string;
  salida: string;
}

export default function LogAsistencia() {
  const params = useLocalSearchParams();
  const [logs, setLogs] = useState<Registro[]>([]);
  const [loading, setLoading] = useState(true);

  // ---- Extraer parámetros ----
  const nombre = (Array.isArray(params.nombre) ? params.nombre[0] : params.nombre) || '';
  const apellido_paterno = (Array.isArray(params.apellido_paterno) ? params.apellido_paterno[0] : params.apellido_paterno) || '';
  const apellido_materno = (Array.isArray(params.apellido_materno) ? params.apellido_materno[0] : params.apellido_materno) || '';
  const numControl = (Array.isArray(params.numControl) ? params.numControl[0] : params.numControl) || '';
  const grupo = (Array.isArray(params.grupo) ? params.grupo[0] : params.grupo) || '';
  const nombreCompleto = `${nombre} ${apellido_paterno} ${apellido_materno}`.trim();

  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
  ) as Record<string, string>;

  // ---- Fetch del historial (lógica original intacta) ----
  useEffect(() => {
    obtenerHistorial();
  }, []);

  const obtenerHistorial = async () => {
    try {
      const response = await fetch(
        `https://proyectocbtis-production.up.railway.app/api/historial/${numControl}`
      );
      const data = await response.json();
      if (Array.isArray(data)) {
        setLogs(data);
      }
    } catch (error) {
      console.error('Error al obtener logs:', error);
    } finally {
      setLoading(false);
    }
  };

  // ---- Tarjeta de cada registro ----
  const renderItem = ({ item }: { item: Registro }) => (
    <View style={styles.logCard}>
      <View style={styles.logHeader}>
        <Text style={styles.logFecha}>{item.fecha}</Text>
      </View>
      <View style={styles.row}>
        <View style={styles.timeContainer}>
          <Text style={styles.timeLabel}>ENTRADA</Text>
          <Text style={styles.timeValue}>{item.entrada}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.timeContainer}>
          <Text style={styles.timeLabel}>SALIDA</Text>
          <Text style={[styles.timeValue, item.salida === '--:--' && styles.pending]}>
            {item.salida}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <HamburgerAlumno
      nombre={nombre}
      nombreCompleto={nombreCompleto}
      numControl={numControl}
      grupo={grupo}
      params={flatParams}
    >
      {/* Nombre del alumno debajo de la topBar */}
      <View style={styles.subHeader}>
        <Text style={styles.studentName}>
          {nombreCompleto.toUpperCase()}
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#9e2323"
          style={{ marginTop: 50 }}
        />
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
    </HamburgerAlumno>
  );
}

const styles = StyleSheet.create({
  subHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  studentName: {
    color: '#888',
    fontSize: 13,
    letterSpacing: 1,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 8,
  },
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
  logFecha: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeContainer: {
    flex: 1,
    alignItems: 'center',
  },
  divider: {
    width: 1,
    height: 30,
    backgroundColor: '#333',
  },
  timeLabel: {
    color: '#555',
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  timeValue: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  pending: {
    color: '#9e2323',
  },
  emptyContainer: {
    marginTop: 100,
    alignItems: 'center',
  },
  emptyText: {
    color: '#444',
    fontSize: 16,
  },
});
