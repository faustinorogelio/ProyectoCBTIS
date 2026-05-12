// ============================================================
// opcionesAlumno/Boleta.tsx - INTEGRADO
// ============================================================

import React, { useState, useEffect } from 'react'; //
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert, // --- NUEVO: Para mostrar errores si falla el server ---
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerAlumno from '../../../components/HamburgerAlumno';

export default function Boleta() {
  const params = useLocalSearchParams();

  const nombre = (Array.isArray(params.nombre) ? params.nombre[0] : params.nombre) || '';
  const apellido_paterno = (Array.isArray(params.apellido_paterno) ? params.apellido_paterno[0] : params.apellido_paterno) || '';
  const apellido_materno = (Array.isArray(params.apellido_materno) ? params.apellido_materno[0] : params.apellido_materno) || '';
  const numControl = (Array.isArray(params.numControl) ? params.numControl[0] : params.numControl) || '';
  const grupo  = (Array.isArray(params.grupo)  ? params.grupo[0]  : params.grupo)  || '';
  const nombreCompleto = `${nombre} ${apellido_paterno} ${apellido_materno}`.trim();

  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
  ) as Record<string, string>;

  // -------------------------------------------------------------------------
  // PARTE 1: DEFINICIÓN DE ESTADOS (Sensores de datos)
  // -------------------------------------------------------------------------
  // Aquí creamos las variables que guardarán la info que traiga Python.
  const [calificaciones, setCalificaciones] = useState<any[]>([]); // Guarda la lista de notas
  const [loading, setLoading] = useState(true); // Indica si todavía está cargando

  // -------------------------------------------------------------------------
  // PARTE 2: EL "GANCHO" DE CONEXIÓN (useEffect)
  // -------------------------------------------------------------------------
  // Esta función se dispara solita al abrir la pantalla.
  // Busca esta parte en tu useEffect:
useEffect(() => {
  const obtenerNotasReal = async () => {
    try {
      // CAMBIAMOS LA IP POR TU URL DE RAILWAY:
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
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Boleta de Calificaciones</Text>

        {/* -----------------------------------------------------------------
            PARTE 3: LÓGICA DE VISUALIZACIÓN (Carga o Tabla)
            ----------------------------------------------------------------- */}
        {loading ? (
          // Si está cargando, muestra el circulito
          <ActivityIndicator size="large" color="#9e2323" style={{ marginTop: 50 }} />
        ) : (
          <View style={styles.table}>
            {/* Encabezado */}
            <View style={[styles.tableRow, styles.tableHeader]}>
              <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2 }]}>Materia</Text>
              <Text style={[styles.tableCell, styles.tableHeaderText, styles.centrado]}>P1</Text>
              <Text style={[styles.tableCell, styles.tableHeaderText, styles.centrado]}>P2</Text>
              <Text style={[styles.tableCell, styles.tableHeaderText, styles.centrado]}>P3</Text>
              <Text style={[styles.tableCell, styles.tableHeaderText, styles.centrado]}>Prom</Text>
            </View>

            {calificaciones.length > 0 ? (
              calificaciones.map((row, i) => (
                <View
                  key={i}
                  style={[styles.tableRow, i % 2 !== 0 && styles.tableRowAlt]}
                >
                  <Text style={[styles.tableCell, { flex: 2 }]}>{row.materia}</Text>
                  <Text style={[styles.tableCell, styles.centrado, styles.calText]}>{row.p1}</Text>
                  <Text style={[styles.tableCell, styles.centrado, styles.calText]}>{row.p2}</Text>
                  <Text style={[styles.tableCell, styles.centrado, styles.calText]}>{row.p3}</Text>
                  <Text style={[styles.tableCell, styles.centrado, styles.promedioText]}>{row.promedio}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.note}>No tienes calificaciones registradas aún.</Text>
            )}
          </View>
        )}

        <Text style={styles.note}>* Datos oficiales del CBTIS 149</Text>

      </ScrollView>
    </HamburgerAlumno>
  );
}

// Los estilos se mantienen exactamente igual
const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#000', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 60 },
  title: { color: '#9e2323', fontSize: 20, fontWeight: '700', marginBottom: 20 },
  table: { width: '100%', borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#222' },
  tableHeader: { backgroundColor: '#9e2323' },
  tableHeaderText: { color: '#fff', fontWeight: '700' },
  tableRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 16 },
  tableRowAlt: { backgroundColor: '#1a1a1a' },
  tableCell: { color: '#ccc', fontSize: 13, flex: 1 },
  centrado: { textAlign: 'center' },
  calText: { color: '#4caf7d', fontWeight: '700' },
  promedioText: { color: '#f0b429', fontWeight: '700', textAlign: 'center' },
  note: { color: '#444', fontSize: 11, marginTop: 18, textAlign: 'center' },
});