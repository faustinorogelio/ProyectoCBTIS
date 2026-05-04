// ============================================================
// opcionesAlumno/Horario.tsx
// ============================================================
// Pantalla de horario del alumno. Vista de SÓLO LECTURA.
// Consume el endpoint GET /api/horario/<no_control> del
// servidor Flask en Railway.
// ============================================================


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 1 – IMPORTACIONES                               │
// │                                                         │
// │  • useState  → guarda los datos del horario, estado de  │
// │    carga y mensajes de error como variables reactivas.  │
// │  • useEffect → ejecuta el fetch UNA vez al montar la    │
// │    pantalla (equivale a componentDidMount).             │
// │  • ActivityIndicator → spinner nativo de React Native.  │
// │  • useLocalSearchParams → lee los parámetros que se     │
// │    pasaron al navegar hacia esta pantalla con           │
// │    router.push({ params: { ... } }).                    │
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
// │                                                         │
// │  Lee la URL base de Railway desde la variable de        │
// │  entorno EXPO_PUBLIC_API_URL definida en tu .env        │
// │                                                         │
// │  Ejemplo de .env:                                       │
// │    EXPO_PUBLIC_API_URL=https://TU-APP.up.railway.app    │
// │                                                         │
// │  Si prefieres no usar .env por ahora, reemplaza la      │
// │  línea por:                                             │
// │    const API_URL = 'https://TU-APP.up.railway.app';     │
// └─────────────────────────────────────────────────────────┘
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://proyectocbtis-production.up.railway.app';


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 3 – TIPO DE DATO (TypeScript)                   │
// │                                                         │
// │  ClaseItem describe exactamente los campos que devuelve │
// │  el endpoint /api/horario/<no_control> en app.py.       │
// │  Si cambias algún nombre de campo en el backend,        │
// │  también cámbialo aquí.                                 │
// └─────────────────────────────────────────────────────────┘
interface ClaseItem {
  clase_id:    number;   // PK de la tabla clases
  dia:         string;   // 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes'
  hora_inicio: string;   // '07:00'
  hora_fin:    string;   // '08:00'
  materia:     string;   // nombre de la materia (columna clases.materia)
  maestro:     string;   // nombre completo del maestro (JOIN con maestros)
  aula:        string;   // salón
}


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 4 – ORDEN FIJO DE DÍAS                          │
// │                                                         │
// │  Aunque el SQL ya ordena por día, este arreglo se usa   │
// │  para agrupar la lista plana del API en secciones por   │
// │  día y garantizar siempre el mismo orden en pantalla.   │
// └─────────────────────────────────────────────────────────┘
const ORDEN_DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 5 – HELPER agruparPorDia                        │
// │                                                         │
// │  Convierte el arreglo plano que llega del API:          │
// │    [ {dia:'Lunes',...}, {dia:'Lunes',...},              │
// │      {dia:'Martes',...} ]                               │
// │  en un arreglo agrupado listo para renderizar:          │
// │    [ { dia:'Lunes',  clases:[...] },                    │
// │      { dia:'Martes', clases:[...] } ]                   │
// └─────────────────────────────────────────────────────────┘
function agruparPorDia(clases: ClaseItem[]) {
  const mapa: Record<string, ClaseItem[]> = {};

  for (const clase of clases) {
    if (!mapa[clase.dia]) mapa[clase.dia] = [];
    mapa[clase.dia].push(clase);
  }

  return ORDEN_DIAS
    .filter(dia => mapa[dia]?.length > 0)
    .map(dia => ({ dia, clases: mapa[dia] }));
}


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 6 – COMPONENTE PRINCIPAL Horario                │
// │                                                         │
// │  Flujo general:                                         │
// │   1. Lee no_control y demás params de navegación.       │
// │   2. Al montarse, llama a /api/horario/<no_control>.    │
// │   3. Mientras carga → muestra spinner.                  │
// │   4. Si falla    → muestra error + botón reintentar.    │
// │   5. Si no hay datos → avisa al alumno.                 │
// │   6. Si hay datos → renderiza tarjetas por día.         │
// └─────────────────────────────────────────────────────────┘
export default function Horario() {

  // ── 6a. Parámetros de navegación ─────────────────────────
  // El ternario Array.isArray() normaliza el valor por si
  // expo-router lo entregara como arreglo en algún edge case.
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

  // flatParams: versión plana requerida por HamburgerAlumno
  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
  ) as Record<string, string>;


  // ── 6b. Estado local ─────────────────────────────────────
  // horario   → datos agrupados que se pintan en pantalla
  // cargando  → true mientras el fetch no termina
  // error     → string con el mensaje de error, o null
  const [horario, setHorario]     = useState<{ dia: string; clases: ClaseItem[] }[]>([]);
  const [cargando, setCargando]   = useState(true);
  const [error, setError]         = useState<string | null>(null);


  // ── 6c. Función de fetch ──────────────────────────────────
  // Se define fuera del useEffect para poder llamarla también
  // desde el botón "Reintentar" sin duplicar código.
  const cargarHorario = async () => {
    setCargando(true);
    setError(null);

    try {
      // Llama al endpoint que agregaste en app.py.
      // numControl viene de los parámetros de navegación.
      const respuesta = await fetch(`${API_URL}/api/horario/${numControl}`);

      if (!respuesta.ok) {
        const body = await respuesta.json().catch(() => ({}));
        throw new Error(body.mensaje ?? `Error del servidor (${respuesta.status})`);
      }

      const datos: ClaseItem[] = await respuesta.json();
      setHorario(agruparPorDia(datos));

    } catch (err: any) {
      setError(err.message ?? 'No se pudo conectar al servidor.');
    } finally {
      setCargando(false);
    }
  };


  // ── 6d. useEffect – dispara el fetch al montar ───────────
  // El arreglo vacío [] significa "ejecuta esto una sola vez".
  useEffect(() => {
    cargarHorario();
  }, []);


  // ── 6e. Render: estado de CARGA ──────────────────────────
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


  // ── 6f. Render: estado de ERROR ───────────────────────────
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


  // ── 6g. Render: sin clases registradas ───────────────────
  if (horario.length === 0) {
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


  // ── 6h. Render: horario completo ─────────────────────────
  // Una tarjeta por día; dentro, una fila por cada clase.
  return (
    <HamburgerAlumno
      nombre={nombre}
      nombreCompleto={nombreCompleto}
      numControl={numControl}
      grupo={grupo}
      params={flatParams}
    >
      <ScrollView contentContainerStyle={styles.container}>

        {/* Título y subtítulo */}
        <Text style={styles.title}>Horario</Text>
        <Text style={styles.subtitle}>Grupo: {grupo}</Text>

        {/* Tarjetas por día */}
        {horario.map((item, i) => (
          <View key={i} style={styles.scheduleItem}>

            {/* Nombre del día */}
            <Text style={styles.scheduleDay}>{item.dia}</Text>

            {/* Filas de clases */}
            {item.clases.map((clase, j) => (
              <View
                key={j}
                style={[
                  styles.claseRow,
                  j < item.clases.length - 1 && styles.claseRowBorder,
                ]}
              >
                {/* Columna hora */}
                <View style={styles.horaCol}>
                  <Text style={styles.horaInicio}>{clase.hora_inicio}</Text>
                  <Text style={styles.horaFin}>{clase.hora_fin}</Text>
                </View>

                {/* Línea divisora vertical */}
                <View style={styles.divisor} />

                {/* Columna info */}
                <View style={styles.infoCol}>
                  <Text style={styles.materiaTexto}>{clase.materia}</Text>
                  <Text style={styles.maestroTexto}>{clase.maestro}</Text>
                  <Text style={styles.aulaTexto}>Aula: {clase.aula}</Text>
                </View>

              </View>
            ))}

          </View>
        ))}

      </ScrollView>
    </HamburgerAlumno>
  );
}


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 7 – ESTILOS                                     │
// │                                                         │
// │  Mantiene el esquema visual del proyecto:               │
// │   • Fondo negro  #000 / #111                            │
// │   • Acento rojo  #9e2323                                │
// │   • Texto blanco / gris medio / gris oscuro             │
// └─────────────────────────────────────────────────────────┘
const styles = StyleSheet.create({

  // ── Contenedor principal del ScrollView ──────────────────
  container: {
    flexGrow: 1,
    backgroundColor: '#000',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 60,
  },

  // ── Título de la pantalla ─────────────────────────────────
  title: {
    color: '#9e2323',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },

  // ── Subtítulo con el nombre del grupo ────────────────────
  subtitle: {
    color: '#666',
    fontSize: 13,
    marginBottom: 20,
  },

  // ── Tarjeta de un día completo ────────────────────────────
  scheduleItem: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#9e2323',
  },

  // ── Nombre del día dentro de la tarjeta ──────────────────
  scheduleDay: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
    marginBottom: 10,
  },

  // ── Fila de una clase individual ─────────────────────────
  claseRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 8,
  },

  // Borde inferior entre clases (excepto la última)
  claseRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#222',
  },

  // ── Columna de hora ───────────────────────────────────────
  horaCol: {
    width: 52,
    alignItems: 'center',
    paddingTop: 2,
  },
  horaInicio: {
    color: '#9e2323',
    fontSize: 13,
    fontWeight: '700',
  },
  horaFin: {
    color: '#555',
    fontSize: 11,
    marginTop: 2,
  },

  // ── Línea divisora vertical entre hora e info ────────────
  divisor: {
    width: 1,
    backgroundColor: '#333',
    marginHorizontal: 10,
    alignSelf: 'stretch',
  },

  // ── Columna de información (materia, maestro, aula) ──────
  infoCol: {
    flex: 1,
  },
  materiaTexto: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  maestroTexto: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
  aulaTexto: {
    color: '#555',
    fontSize: 11,
    marginTop: 2,
  },

  // ── Pantallas de estado (carga / error / vacío) ───────────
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
