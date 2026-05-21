import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  ActivityIndicator, TouchableOpacity, useColorScheme,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerAlumno from '../../../components/HamburgerAlumno';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://proyectocbtis-production.up.railway.app';

const light = {
  bg:           '#FDFCFB',
  centradoBg:   '#FDFCFB',
  title:        '#69152B',
  subtitle:     '#6B6B6B',
  cardBg:       '#FFFFFF',
  cardBorder:   '#69152B',
  cardTitle:    '#2D2D2D',
  hora:         '#69152B',
  divisor:      '#E8E4E0',
  maestro:      '#6B6B6B',
  aula:         '#B0A8A0',
  info:         '#6B6B6B',
  error:        '#69152B',
  btnBorder:    '#69152B',
  btnText:      '#69152B',
};
const dark = {
  bg:           '#000000',
  centradoBg:   '#000000',
  title:        '#9e2323',
  subtitle:     '#666666',
  cardBg:       '#111111',
  cardBorder:   '#9e2323',
  cardTitle:    '#ffffff',
  hora:         '#9e2323',
  divisor:      '#333333',
  maestro:      '#888888',
  aula:         '#555555',
  info:         '#666666',
  error:        '#9e2323',
  btnBorder:    '#9e2323',
  btnText:      '#9e2323',
};

interface ClaseItem {
  clase_id: number;
  materia:  string;
  horario:  string;
  dias:     string;
  grupo:    string;
}

export default function Horario() {
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;

  const params = useLocalSearchParams();
  const nombre = (Array.isArray(params.nombre) ? params.nombre[0] : params.nombre) || '';
  const apellido_paterno = (Array.isArray(params.apellido_paterno) ? params.apellido_paterno[0] : params.apellido_paterno) || '';
  const apellido_materno = (Array.isArray(params.apellido_materno) ? params.apellido_materno[0] : params.apellido_materno) || '';
  const numControl = (Array.isArray(params.numControl) ? params.numControl[0] : params.numControl) || '';
  const grupo = (Array.isArray(params.grupo) ? params.grupo[0] : params.grupo) || '';
  const nombreCompleto = `${nombre} ${apellido_paterno} ${apellido_materno}`.trim();
  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
  ) as Record<string, string>;

  const [clases, setClases]     = useState<ClaseItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError]       = useState<string | null>(null);

  const cargarHorario = async () => {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await fetch(`${API_URL}/api/horario/${numControl}`);
      if (!respuesta.ok) {
        const body = await respuesta.json().catch(() => ({}));
        throw new Error(body.mensaje ?? `Error del servidor (${respuesta.status})`);
      }
      const datos: ClaseItem[] = await respuesta.json();
      setClases(datos);
    } catch (err: any) {
      setError(err.message ?? 'No se pudo conectar al servidor.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargarHorario(); }, []);

  if (cargando) {
    return (
      <HamburgerAlumno nombre={nombre} nombreCompleto={nombreCompleto} numControl={numControl} grupo={grupo} params={flatParams}>
        <View style={[styles.centrado, { backgroundColor: C.centradoBg }]}>
          <ActivityIndicator size="large" color="#9e2323" />
          <Text style={[styles.textoInfo, { color: C.info }]}>Cargando horario…</Text>
        </View>
      </HamburgerAlumno>
    );
  }

  if (error) {
    return (
      <HamburgerAlumno nombre={nombre} nombreCompleto={nombreCompleto} numControl={numControl} grupo={grupo} params={flatParams}>
        <View style={[styles.centrado, { backgroundColor: C.centradoBg }]}>
          <Text style={[styles.textoError, { color: C.error }]}>⚠  {error}</Text>
          <TouchableOpacity style={[styles.btnReintentar, { borderColor: C.btnBorder }]} onPress={cargarHorario}>
            <Text style={[styles.btnReintentarTexto, { color: C.btnText }]}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      </HamburgerAlumno>
    );
  }

  if (clases.length === 0) {
    return (
      <HamburgerAlumno nombre={nombre} nombreCompleto={nombreCompleto} numControl={numControl} grupo={grupo} params={flatParams}>
        <View style={[styles.centrado, { backgroundColor: C.centradoBg }]}>
          <Text style={[styles.textoInfo, { color: C.info }]}>No hay clases registradas para este grupo.</Text>
        </View>
      </HamburgerAlumno>
    );
  }

  return (
    <HamburgerAlumno nombre={nombre} nombreCompleto={nombreCompleto} numControl={numControl} grupo={grupo} params={flatParams}>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>
        <Text style={[styles.title, { color: C.title }]}>Horario</Text>
        <Text style={[styles.subtitle, { color: C.subtitle }]}>Grupo: {grupo}</Text>

        {clases.map((clase, i) => (
      <View key={i} style={[styles.scheduleItem, { backgroundColor: C.cardBg, borderLeftColor: C.cardBorder }]}>
        <Text style={[styles.scheduleDay, { color: C.cardTitle }]}>{clase.materia}</Text>
        
        <View style={styles.claseRow}>
          {/* Removemos la columna angosta de la izquierda para que no estorbe */}
          <View style={styles.infoCol}>
            <Text style={[styles.maestroTexto, { color: C.maestro, fontSize: 13, fontWeight: '600' }]}>
              📅 Sesiones:
            </Text>
            
            {/* Separamos los pipes por saltos de línea para que se vea como una lista limpia en el celular */}
            {clase.dias.split(' | ').map((sesion, index) => (
              <Text key={index} style={[styles.aulaTexto, { color: C.hora, marginLeft: 15, marginTop: 4, fontSize: 13 }]}>
                • {sesion}
              </Text>
            ))}
            
            <Text style={[styles.aulaTexto, { color: C.aula, marginTop: 8 }]}>Grupo: {clase.grupo}</Text>
          </View>
        </View>
      </View>
    ))}
      </ScrollView>
    </HamburgerAlumno>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 60 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 13, marginBottom: 20 },
  scheduleItem: { borderRadius: 12, padding: 14, marginBottom: 12, borderLeftWidth: 3 },
  scheduleDay: { fontWeight: '700', fontSize: 15, marginBottom: 10 },
  claseRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 4 },
  horaCol: { width: 80, alignItems: 'center', paddingTop: 2 },
  horaInicio: { fontSize: 13, fontWeight: '700' },
  divisor: { width: 1, marginHorizontal: 10, alignSelf: 'stretch' },
  infoCol: { flex: 1 },
  maestroTexto: { fontSize: 12, marginTop: 2 },
  aulaTexto: { fontSize: 11, marginTop: 4 },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  textoInfo: { fontSize: 14, marginTop: 12, textAlign: 'center' },
  textoError: { fontSize: 14, textAlign: 'center', marginBottom: 20 },
  btnReintentar: { borderWidth: 1, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 28 },
  btnReintentarTexto: { fontSize: 14, fontWeight: '600' },
});