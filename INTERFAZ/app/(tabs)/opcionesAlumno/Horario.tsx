// ============================================================
// opcionesAlumno/Horario.tsx
// ============================================================
// Pantalla de horario del alumno. Vista de SÓLO LECTURA.
// Consume el endpoint GET /api/horario/<no_control> del
// servidor Flask en Railway.
// ============================================================


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 1 – IMPORTACIONES                               │
// └─────────────────────────────────────────────────────────┘
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerAlumno from '../../../components/HamburgerAlumno';


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 2 – URL DEL SERVIDOR                            │
// └─────────────────────────────────────────────────────────┘
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://proyectocbtis-production.up.railway.app';


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 3 – TIPO DE DATO                                │
// │                                                         │
// │  Refleja exactamente los campos que devuelve el API:    │
// │  clase_id · materia · horario · dias · grupo            │
// │  (la tabla clases no tiene columna de día separado,     │
// │   los días van como string en la columna Dias)          │
// └─────────────────────────────────────────────────────────┘
interface ClaseItem {
  clase_id: number;
  materia:  string;
  horario:  string;   // ej. "07:00–08:00"
  dias:     string;   // ej. "Lun–Mié–Vie"
  grupo:    string;
}


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 4 – COMPONENTE PRINCIPAL                        │
// └─────────────────────────────────────────────────────────┘
export default function Horario() {

  // ── 4a. Parámetros de navegación ─────────────────────────
  const params = useLocalSearchParams();

  const nombre = (Array.isArray(params.nombre)
    ? params.nombre[0] : params.nombre) || '';
  const apellido_paterno = (Array.isArray(params.apellido_paterno)
    ? params.apellido_paterno[0] : params.apellido_paterno) || '';
  const apellido_materno = (Array.isArray(params.apellido_materno)
    ? params.apellido_materno[0] : params.apellido_materno) || '';
  const numControl = (Array.isArray(params.numControl)
    ? params.numControl[0] : params.numControl) || '';
  const grupo = (Array.isArray(params.grupo)
    ? params.grupo[0] : params.grupo) || '';

  const nombreCompleto = `${nombre} ${apellido_paterno} ${apellido_materno}`.trim();

  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
  ) as Record<string, string>;


  // ── 4b. Estado local ─────────────────────────────────────
  // Lista plana de clases — NO se agrupa por día porque la
  // tabla guarda los días como string en la columna Dias.
  const [clases,   setClases]   = useState<ClaseItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error,    setError]    = useState<string | null>(null);


  // ── 4c. Función de fetch ──────────────────────────────────
  const cargarHorario = async () => {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await fetch(`${API_URL}/api/horario/${numControl}`);

      if (!respuesta.ok) {
        const body = await respuesta.json().catch(() => ({}));
        throw new Error(body.mensaje ?? `Error del servidor (${respuesta.status})`);
      }

      // El API devuelve un arreglo plano de ClaseItem
      // (NO agrupado por día — la tabla no tiene esa estructura)
      const datos: ClaseItem[] = await respuesta.json();
      setClases(datos);

    } catch (err: any) {
      setError(err.message ?? 'No se pudo conectar al servidor.');
    } finally {
      setCargando(false);
    }
  };


  // ── 4d. useEffect ─────────────────────────────────────────
  useEffect(() => {
    cargarHorario();
  }, []);


  // ── 4e. Render: CARGA ─────────────────────────────────────
  if (cargando) {
    return (
      <HamburgerAlumno
        nombre={nombre}
        nombreCompleto={nombreCompleto}
        numControl={numControl}
        grupo={grupo}
        params={flatParams}
      >
        <View style={styles.centrado}>
          <ActivityIndicator size="large" color="#9e2323" />
          <Text style={styles.textoInfo}>Cargando horario…</Text>
        </View>
      </HamburgerAlumno>
    );
  }


  // ── 4f. Render: ERROR ─────────────────────────────────────
  if (error) {
    return (
      <HamburgerAlumno
        nombre={nombre}
        nombreCompleto={nombreCompleto}
        numControl={numControl}
        grupo={grupo}
        params={flatParams}
      >
        <View style={styles.centrado}>
          <Text style={styles.textoError}>⚠  {error}</Text>
          <TouchableOpacity style={styles.btnReintentar} onPress={cargarHorario}>
            <Text style={styles.btnReintentarTexto}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      </HamburgerAlumno>
    );
  }


  // ── 4g. Render: SIN CLASES ───────────────────────────────
  if (clases.length === 0) {
    return (
      <HamburgerAlumno
        nombre={nombre}
        nombreCompleto={nombreCompleto}
        numControl={numControl}
        grupo={grupo}
        params={flatParams}
      >
        <View style={styles.centrado}>
          <Text style={styles.textoInfo}>
            No hay clases registradas para este grupo.
          </Text>
        </View>
      </HamburgerAlumno>
    );
  }


  // ── 4h. Render: LISTA DE CLASES ──────────────────────────
  // Una tarjeta por cada clase. No hay agrupación por día
  // porque la columna Dias contiene todos los días juntos
  // como un string (ej. "Lun–Mié–Vie").
  return (
    <HamburgerAlumno
      nombre={nombre}
      nombreCompleto={nombreCompleto}
      numControl={numControl}
      grupo={grupo}
      params={flatParams}
    >
      <ScrollView contentContainerStyle={styles.container}>

        <Text style={styles.title}>Horario</Text>
        <Text style={styles.subtitle}>Grupo: {grupo}</Text>

        {clases.map((clase, i) => (
          <View key={i} style={styles.scheduleItem}>

            {/* Nombre de la materia como encabezado */}
            <Text style={styles.scheduleDay}>{clase.materia}</Text>

            {/* Fila: horario */}
            <View style={styles.claseRow}>
              <View style={styles.horaCol}>
                <Text style={styles.horaInicio}>{clase.horario}</Text>
              </View>
              <View style={styles.divisor} />
              <View style={styles.infoCol}>
                <Text style={styles.maestroTexto}>📅 {clase.dias}</Text>
                <Text style={styles.aulaTexto}>Grupo: {clase.grupo}</Text>
              </View>
            </View>

          </View>
        ))}

      </ScrollView>
    </HamburgerAlumno>
  );
}


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 5 – ESTILOS                                     │
// └─────────────────────────────────────────────────────────┘
const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#000',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 60,
  },
  title: {
    color: '#9e2323',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    color: '#666',
    fontSize: 13,
    marginBottom: 20,
  },
  scheduleItem: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#9e2323',
  },
  scheduleDay: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
    marginBottom: 10,
  },
  claseRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  horaCol: {
    width: 80,
    alignItems: 'center',
    paddingTop: 2,
  },
  horaInicio: {
    color: '#9e2323',
    fontSize: 13,
    fontWeight: '700',
  },
  divisor: {
    width: 1,
    backgroundColor: '#333',
    marginHorizontal: 10,
    alignSelf: 'stretch',
  },
  infoCol: {
    flex: 1,
  },
  maestroTexto: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
  aulaTexto: {
    color: '#555',
    fontSize: 11,
    marginTop: 4,
  },
  centrado: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#000',
  },
  textoInfo: {
    color: '#666',
    fontSize: 14,
    marginTop: 12,
    textAlign: 'center',
  },
  textoError: {
    color: '#9e2323',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  btnReintentar: {
    borderWidth: 1,
    borderColor: '#9e2323',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 28,
  },
  btnReintentarTexto: {
    color: '#9e2323',
    fontSize: 14,
    fontWeight: '600',
  },
});
