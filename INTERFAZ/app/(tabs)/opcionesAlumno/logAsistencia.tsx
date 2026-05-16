import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerAlumno from '../../../components/HamburgerAlumno';
import { useAppColorScheme } from '../../../hooks/useAppColorScheme';
const light = {
  bg:          '#FDFCFB',
  studentName: '#6B6B6B',
  cardBg:      '#FFFFFF',
  cardBorder:  '#E8E4E0',
  headerBorder:'#E8E4E0',
  fecha:       '#2D2D2D',
  label:       '#B0A8A0',
  value:       '#2D2D2D',
  divider:     '#E8E4E0',
  empty:       '#B0A8A0',
  pending:     '#69152B',
};
const dark = {
  bg:          '#000000',
  studentName: '#888888',
  cardBg:      '#111111',
  cardBorder:  '#222222',
  headerBorder:'#222222',
  fecha:       '#ffffff',
  label:       '#555555',
  value:       '#ffffff',
  divider:     '#333333',
  empty:       '#444444',
  pending:     '#9e2323',
};

interface Registro {
  id: number;
  fecha: string;
  entrada: string;
  salida: string;
}

export default function LogAsistencia() {
  const scheme = useAppColorScheme();
  const C = scheme === 'dark' ? dark : light;

  const params = useLocalSearchParams();
  const [logs, setLogs] = useState<Registro[]>([]);
  const [loading, setLoading] = useState(true);

  const nombre = (Array.isArray(params.nombre) ? params.nombre[0] : params.nombre) || '';
  const apellido_paterno = (Array.isArray(params.apellido_paterno) ? params.apellido_paterno[0] : params.apellido_paterno) || '';
  const apellido_materno = (Array.isArray(params.apellido_materno) ? params.apellido_materno[0] : params.apellido_materno) || '';
  const numControl = (Array.isArray(params.numControl) ? params.numControl[0] : params.numControl) || '';
  const grupo = (Array.isArray(params.grupo) ? params.grupo[0] : params.grupo) || '';
  const nombreCompleto = `${nombre} ${apellido_paterno} ${apellido_materno}`.trim();
  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
  ) as Record<string, string>;

  useEffect(() => { obtenerHistorial(); }, []);

  const obtenerHistorial = async () => {
    try {
      const response = await fetch(`https://proyectocbtis-production.up.railway.app/api/historial/${numControl}`);
      const data = await response.json();
      if (Array.isArray(data)) setLogs(data);
    } catch (error) {
      console.error('Error al obtener logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }: { item: Registro }) => (
    <View style={[styles.logCard, { backgroundColor: C.cardBg, borderColor: C.cardBorder }]}>
      <View style={[styles.logHeader, { borderBottomColor: C.headerBorder }]}>
        <Text style={[styles.logFecha, { color: C.fecha }]}>{item.fecha}</Text>
      </View>
      <View style={styles.row}>
        <View style={styles.timeContainer}>
          <Text style={[styles.timeLabel, { color: C.label }]}>ENTRADA</Text>
          <Text style={[styles.timeValue, { color: C.value }]}>{item.entrada}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: C.divider }]} />
        <View style={styles.timeContainer}>
          <Text style={[styles.timeLabel, { color: C.label }]}>SALIDA</Text>
          <Text style={[styles.timeValue, { color: C.value }, item.salida === '--:--' && { color: C.pending }]}>
            {item.salida}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <HamburgerAlumno nombre={nombre} nombreCompleto={nombreCompleto} numControl={numControl} grupo={grupo} params={flatParams}>
      <View style={[styles.subHeader, { backgroundColor: C.bg }]}>
        <Text style={[styles.studentName, { color: C.studentName }]}>{nombreCompleto.toUpperCase()}</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#9e2323" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, { backgroundColor: C.bg }]}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyText, { color: C.empty }]}>Sin registros de asistencia</Text>
            </View>
          }
        />
      )}
    </HamburgerAlumno>
  );
}

const styles = StyleSheet.create({
  subHeader: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  studentName: { fontSize: 13, letterSpacing: 1 },
  list: { paddingHorizontal: 20, paddingBottom: 40, paddingTop: 8 },
  logCard: { borderRadius: 16, padding: 18, marginBottom: 15, borderWidth: 1 },
  logHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, borderBottomWidth: 1, paddingBottom: 10 },
  logFecha: { fontSize: 16, fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timeContainer: { flex: 1, alignItems: 'center' },
  divider: { width: 1, height: 30 },
  timeLabel: { fontSize: 10, fontWeight: 'bold', marginBottom: 5 },
  timeValue: { fontSize: 18, fontWeight: '700' },
  emptyContainer: { marginTop: 100, alignItems: 'center' },
  emptyText: { fontSize: 16 },
});