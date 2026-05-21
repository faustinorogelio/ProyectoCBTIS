import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  ActivityIndicator, Alert, useColorScheme,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerAlumno from '../../../components/HamburgerAlumno';

const light = {
  bg:          '#FDFCFB',
  title:       '#69152B',
  headerBg:    '#69152B',
  headerText:  '#FFFFFF',
  rowAlt:      '#F5F0EE',
  cell:        '#2D2D2D',
  border:      '#E8E4E0',
  note:        '#B0A8A0',
};
const dark = {
  bg:          '#000000',
  title:       '#9e2323',
  headerBg:    '#9e2323',
  headerText:  '#FFFFFF',
  rowAlt:      '#1a1a1a',
  cell:        '#cccccc',
  border:      '#222222',
  note:        '#444444',
};

export default function Boleta() {
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;

  const params = useLocalSearchParams();
  const nombre = (Array.isArray(params.nombre) ? params.nombre[0] : params.nombre) || '';
  const apellido_paterno = (Array.isArray(params.apellido_paterno) ? params.apellido_paterno[0] : params.apellido_paterno) || '';
  const apellido_materno = (Array.isArray(params.apellido_materno) ? params.apellido_materno[0] : params.apellido_materno) || '';
  const numControl = (Array.isArray(params.numControl) ? params.numControl[0] : params.numControl) || '';
  const grupo = (Array.isArray(params.grupo) ? params.grupo[0] : params.grupo) || '';
  const nombreCompleto = `${nombre || ''} ${apellido_paterno || ''} ${apellido_materno || ''}`.replace(/\s+/g, ' ').trim();
  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
  ) as Record<string, string>;

  const [calificaciones, setCalificaciones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const obtenerNotasReal = async () => {
      try {
        const response = await fetch(`https://proyectocbtis-production.up.railway.app/api/boleta/${numControl}`);
        const data = await response.json();
        setCalificaciones(data);
      } catch (error) {
        console.error("Error conectando:", error);
        Alert.alert("Error de Conexión", "No pudimos traer tus notas.");
      } finally {
        setLoading(false);
      }
    };
    if (numControl) { obtenerNotasReal(); }
  }, [numControl]);

  return (
    <HamburgerAlumno
      nombre={nombre}
      nombreCompleto={nombreCompleto}
      numControl={numControl}
      grupo={grupo}
      params={flatParams}
    >
      <View style={{ flex: 1 }}>
        
        <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>
          <Text style={[styles.title, { color: C.title }]}>Boleta de Calificaciones</Text>

          {loading ? (
            <ActivityIndicator size="large" color="#9e2323" style={{ marginTop: 50 }} />
          ) : (
            <View style={[styles.table, { borderColor: C.border }]}>
              <View style={[styles.tableRow, { backgroundColor: C.headerBg }]}>
                <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2, color: C.headerText }]}>Materia</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText, styles.centrado, { color: C.headerText }]}>P1</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText, styles.centrado, { color: C.headerText }]}>P2</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText, styles.centrado, { color: C.headerText }]}>P3</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText, styles.centrado, { color: C.headerText }]}>Prom</Text>
              </View>

              {calificaciones.length > 0 ? (
                calificaciones.map((row, i) => (
                  <View key={i} style={[styles.tableRow, i % 2 !== 0 && { backgroundColor: C.rowAlt }]}>
                    <Text style={[styles.tableCell, { flex: 2, color: C.cell }]}>{row.materia}</Text>
                    <Text style={[styles.tableCell, styles.centrado, styles.calText]}>{row.p1}</Text>
                    <Text style={[styles.tableCell, styles.centrado, styles.calText]}>{row.p2}</Text>
                    <Text style={[styles.tableCell, styles.centrado, styles.calText]}>{row.p3}</Text>
                    <Text style={[styles.tableCell, styles.centrado, styles.promedioText]}>{row.promedio}</Text>
                  </View>
                ))
              ) : (
                <Text style={[styles.note, { color: C.note }]}>No tienes calificaciones registradas aún.</Text>
              )}
            </View>
          )}

          <Text style={[styles.note, { color: C.note }]}>* Datos oficiales del CBTIS 149</Text>
        </ScrollView>

      </View>
    </HamburgerAlumno>
  );
}
const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 60 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 20 },
  table: { width: '100%', borderRadius: 12, overflow: 'hidden', borderWidth: 1 },
  tableHeaderText: { fontWeight: '700' },
  tableRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 16 },
  tableCell: { fontSize: 13, flex: 1 },
  centrado: { textAlign: 'center' },
  calText: { color: '#4caf7d', fontWeight: '700' },
  promedioText: { color: '#f0b429', fontWeight: '700', textAlign: 'center' },
  note: { fontSize: 11, marginTop: 18, textAlign: 'center' },
});