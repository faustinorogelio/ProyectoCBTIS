// ============================================================
// BLOQUE 1: IMPORTACIONES
// ============================================================
// Se importan exactamente los mismos módulos que en el dashboard
// del alumno, a excepción de Image que ya NO se necesita porque
// el maestro no tiene código QR.
//
// Módulos clave:
//   - Animated   → para la animación de deslizamiento del drawer.
//   - TouchableWithoutFeedback → cierra el menú al tocar fuera.
//   - Dimensions → obtiene el ancho de pantalla para el overlay.
//   - useRef     → guarda el valor de la animación sin re-renders.
// ============================================================
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  TouchableWithoutFeedback,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

// Ancho del panel lateral y ancho total de la pantalla
const DRAWER_WIDTH = 260;
const { width: SCREEN_WIDTH } = Dimensions.get('window');


// ============================================================
// BLOQUE 2: ESTADO Y PARÁMETROS DE RUTA
// ============================================================
// El componente se llama DashboardMaestro (diferente al alumno).
//
// Estados nuevos respecto a una pantalla básica:
//   - hasMounted  → evita parpadeo al cargar con Expo Router.
//   - menuOpen    → true cuando el drawer está abierto.
//   - activeTab   → pestaña activa: 'dashboard' | 'clases' |
//                   'asistencias' | 'calificaciones'.
//   - drawerAnim  → valor animado que empieza en -260 (oculto).
//
// Parámetros de ruta que llegan desde el Login del maestro:
//   - numEmpleado → número de empleado / ID del maestro.
//   - nombre      → primer nombre del maestro.
//   - apellido    → apellido del maestro.
//   - materia     → materia que imparte (ej: "Programación").
// ============================================================
export default function DashboardMaestro() {
  const [hasMounted, setHasMounted]   = useState(false);
  const [menuOpen,   setMenuOpen]     = useState(false);
  const [activeTab,  setActiveTab]    = useState<
    'dashboard' | 'clases' | 'asistencias' | 'calificaciones'
  >('dashboard');

  // Valor animado: inicia fuera de pantalla (izquierda)
  const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  // ---------------------------------------------------------------
  // Lectura de parámetros de ruta
  // Se leen con fallbacks múltiples para no mostrar "undefined"
  // aunque el Login envíe las claves con distinto nombre.
  //
  // Si tu pantalla de Login envía los params con claves distintas
  // (ej: 'name' en vez de 'nombre') agrégalas aquí como fallback.
  // ---------------------------------------------------------------
  const params = useLocalSearchParams();

  // Número de empleado: prueba 'numEmpleado', luego 'id_empleado'
  const rawEmpleado = params.numEmpleado ?? params.id_empleado ?? params.id ?? '';
  const numEmpleado = Array.isArray(rawEmpleado) ? rawEmpleado[0] : rawEmpleado;

  // Nombre: prueba 'nombre', luego 'name', luego 'n'
  const rawNombre = params.nombre ?? params.name ?? params.n ?? '';
  const n = Array.isArray(rawNombre) ? rawNombre[0] : String(rawNombre);

  // Apellido: prueba 'apellido', luego 'apellidos', luego 'ap'
  const rawApellido = params.apellido ?? params.apellidos ?? params.ap ?? '';
  const ap = Array.isArray(rawApellido) ? rawApellido[0] : String(rawApellido);

  // Materia: prueba 'materia', luego 'asignatura'
  const rawMateria = params.materia ?? params.asignatura ?? '';
  const materia = Array.isArray(rawMateria) ? rawMateria[0] : String(rawMateria) || undefined;

  const router = useRouter();


  // ============================================================
  // BLOQUE 3: EFECTO DE MONTAJE
  // ============================================================
  // useEffect con arreglo vacío [] → se ejecuta una sola vez
  // justo después del primer render.
  // Pone hasMounted en true, lo que permite mostrar el contenido
  // real de la pantalla y evita el flash negro de Expo Router.
  // ============================================================
  useEffect(() => {
    setHasMounted(true);
  }, []);

  // Mientras no haya montado, retornamos una pantalla negra vacía
  if (!hasMounted) {
    return <View style={{ flex: 1, backgroundColor: '#000' }} />;
  }


  // ============================================================
  // BLOQUE 4: FUNCIONES DEL MENÚ HAMBURGUESA
  // ============================================================
  // openMenu()
  //   1. Activa menuOpen para que aparezca el overlay oscuro.
  //   2. Anima drawerAnim de -260 → 0 en 300ms (panel entra).
  //   useNativeDriver: true mejora el rendimiento usando la GPU.
  //
  // closeMenu()
  //   1. Anima drawerAnim de 0 → -260 en 300ms (panel sale).
  //   2. Al TERMINAR la animación (callback .start()) desactiva
  //      menuOpen para quitar el overlay de la pantalla.
  //
  // navigateTo(tab)
  //   1. Actualiza activeTab con la opción seleccionada.
  //   2. Llama a closeMenu() para cerrar el drawer.
  // ============================================================
  const openMenu = () => {
    setMenuOpen(true);
    Animated.timing(drawerAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const closeMenu = () => {
    Animated.timing(drawerAnim, {
      toValue: -DRAWER_WIDTH,
      duration: 300,
      useNativeDriver: true,
    }).start(() => setMenuOpen(false));
  };

  const navigateTo = (
    tab: 'dashboard' | 'clases' | 'asistencias' | 'calificaciones'
  ) => {
    setActiveTab(tab);
    closeMenu();
  };


  // ============================================================
  // BLOQUE 5: CONTENIDO DE CADA PESTAÑA (renderContent)
  // ============================================================
  // Función que retorna el JSX correcto según activeTab.
  // Usa un switch con 4 casos:
  //
  //  'clases'
  //    → Tarjetas por grupo (5 grupos de ejemplo) con el horario
  //      del maestro: nombre del grupo, materia y horario.
  //
  //  'asistencias'
  //    → Tabla con lista de alumnos y su estado del día
  //      (Presente / Ausente / Tardanza) con colores distintivos.
  //      Incluye un resumen de totales al inicio.
  //
  //  'calificaciones'
  //    → Tabla con alumnos y sus calificaciones por parcial
  //      (P1, P2, P3) y el promedio calculado.
  //
  //  'dashboard' (default)
  //    → Pantalla de inicio: tarjeta con los datos del maestro
  //      (nombre, empleado, materia) y un resumen de estadísticas
  //      rápidas (grupos, alumnos, promedio general).
  // ============================================================
  const renderContent = () => {
    switch (activeTab) {

      // -------------------- CLASES --------------------
      // Muestra los grupos que tiene asignados el maestro.
      // Cada tarjeta tiene: nombre del grupo, materia, horario
      // y salón. El borde izquierdo guinda los identifica.
      case 'clases':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>📚  Mis Clases</Text>
            {[
              { grupo: '3°A', materia: materia ?? 'Programación', horario: 'Lun–Mié–Vie   7:00–9:00',  salon: 'Aula 12' },
              { grupo: '3°B', materia: materia ?? 'Programación', horario: 'Mar–Jue        7:00–9:00',  salon: 'Aula 12' },
              { grupo: '4°A', materia: materia ?? 'Programación', horario: 'Lun–Mié        9:00–11:00', salon: 'Lab. Cómputo' },
              { grupo: '4°B', materia: materia ?? 'Programación', horario: 'Mar–Jue        9:00–11:00', salon: 'Lab. Cómputo' },
              { grupo: '5°A', materia: materia ?? 'Programación', horario: 'Vie            7:00–10:00', salon: 'Aula 15' },
            ].map((item, i) => (
              <View key={i} style={styles.classCard}>
                <View style={styles.classCardTop}>
                  <Text style={styles.classGroup}>{item.grupo}</Text>
                  <Text style={styles.classSalon}>{item.salon}</Text>
                </View>
                <Text style={styles.classMateria}>{item.materia}</Text>
                <Text style={styles.classHorario}>🕐 {item.horario}</Text>
              </View>
            ))}
            <Text style={styles.tabNote}>
              * Datos de ejemplo. Próximamente conectado al sistema.
            </Text>
          </View>
        );

      // -------------------- ASISTENCIAS --------------------
      // Muestra la lista de alumnos con su estado de asistencia
      // del día actual. Al inicio hay un resumen con contadores
      // de Presentes, Ausentes y Tardanzas.
      case 'asistencias':
        const asistencias = [
          { nombre: 'García López, Ana',      estado: 'Presente' },
          { nombre: 'Martínez Ruiz, Carlos',  estado: 'Tardanza' },
          { nombre: 'Pérez Torres, Diana',    estado: 'Presente' },
          { nombre: 'López Hernández, Emilio',estado: 'Ausente'  },
          { nombre: 'Ramírez Cruz, Fernanda', estado: 'Presente' },
          { nombre: 'Sánchez Morales, Gael',  estado: 'Presente' },
          { nombre: 'Torres Ávila, Hana',     estado: 'Ausente'  },
        ];
        const presentes  = asistencias.filter(a => a.estado === 'Presente').length;
        const ausentes   = asistencias.filter(a => a.estado === 'Ausente').length;
        const tardanzas  = asistencias.filter(a => a.estado === 'Tardanza').length;

        return (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>📅  Asistencias  –  Hoy</Text>

            {/* Resumen de totales */}
            <View style={styles.summaryRow}>
              <View style={[styles.summaryBox, styles.summaryPresent]}>
                <Text style={styles.summaryNum}>{presentes}</Text>
                <Text style={styles.summaryLabel}>Presentes</Text>
              </View>
              <View style={[styles.summaryBox, styles.summaryAbsent]}>
                <Text style={styles.summaryNum}>{ausentes}</Text>
                <Text style={styles.summaryLabel}>Ausentes</Text>
              </View>
              <View style={[styles.summaryBox, styles.summaryLate]}>
                <Text style={styles.summaryNum}>{tardanzas}</Text>
                <Text style={styles.summaryLabel}>Tardanzas</Text>
              </View>
            </View>

            {/* Lista de alumnos */}
            {asistencias.map((item, i) => (
              <View key={i} style={styles.attendanceItem}>
                <Text style={styles.attendanceName}>{item.nombre}</Text>
                <Text
                  style={[
                    styles.attendanceStatus,
                    item.estado === 'Presente'
                      ? styles.statusPresent
                      : item.estado === 'Ausente'
                      ? styles.statusAbsent
                      : styles.statusLate,
                  ]}
                >
                  {item.estado}
                </Text>
              </View>
            ))}
            <Text style={styles.tabNote}>
              * Datos de ejemplo. Próximamente conectado al sistema.
            </Text>
          </View>
        );

      // -------------------- CALIFICACIONES --------------------
      // Tabla con calificaciones por parcial (P1, P2, P3) y el
      // promedio final de cada alumno. El promedio se colorea en
      // verde si es ≥ 7, en rojo si es reprobatorio.
      case 'calificaciones':
        const alumnos = [
          { nombre: 'García López, Ana',       p1: 9,  p2: 10, p3: 9  },
          { nombre: 'Martínez Ruiz, Carlos',   p1: 7,  p2: 6,  p3: 8  },
          { nombre: 'Pérez Torres, Diana',     p1: 10, p2: 9,  p3: 10 },
          { nombre: 'López Hdz., Emilio',      p1: 5,  p2: 6,  p3: 5  },
          { nombre: 'Ramírez Cruz, Fernanda',  p1: 8,  p2: 9,  p3: 8  },
          { nombre: 'Sánchez Mor., Gael',      p1: 7,  p2: 7,  p3: 8  },
          { nombre: 'Torres Ávila, Hana',      p1: 6,  p2: 5,  p3: 7  },
        ];

        return (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>📊  Calificaciones</Text>
            <View style={styles.table}>
              {/* Encabezado de la tabla */}
              <View style={[styles.tableRow, styles.tableHeader]}>
                <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2 }]}>Alumno</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText]}>P1</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText]}>P2</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText]}>P3</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText]}>Prom.</Text>
              </View>
              {/* Filas de alumnos */}
              {alumnos.map((item, i) => {
                const prom = ((item.p1 + item.p2 + item.p3) / 3).toFixed(1);
                const aprobado = parseFloat(prom) >= 7;
                return (
                  <View
                    key={i}
                    style={[styles.tableRow, i % 2 === 0 && styles.tableRowAlt]}
                  >
                    <Text style={[styles.tableCell, { flex: 2, fontSize: 12 }]}>
                      {item.nombre}
                    </Text>
                    <Text style={styles.tableCell}>{item.p1}</Text>
                    <Text style={styles.tableCell}>{item.p2}</Text>
                    <Text style={styles.tableCell}>{item.p3}</Text>
                    <Text
                      style={[
                        styles.tableCell,
                        styles.promText,
                        aprobado ? styles.promAprobado : styles.promReprobado,
                      ]}
                    >
                      {prom}
                    </Text>
                  </View>
                );
              })}
            </View>
            <Text style={styles.tabNote}>
              * Datos de ejemplo. Próximamente conectado al sistema.
            </Text>
          </View>
        );

      // -------------------- DASHBOARD (inicio) --------------------
      // Pantalla principal: tarjeta con los datos del maestro
      // y 3 indicadores rápidos (grupos, alumnos, promedio).
      // No tiene QR (solo el alumno lo usa).
      default:
        return (
          <>
            {/* Tarjeta de información del maestro */}
            <View style={styles.card}>
              <Text style={styles.cardRole}>👨‍🏫  Maestro</Text>
              <Text style={styles.fullName}>{n} {ap}</Text>
              <View style={styles.infoRow}>
                <Text style={styles.label}>No. Empleado:</Text>
                <Text style={styles.value}>{numEmpleado}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.label}>Materia:</Text>
                <Text style={styles.value}>{materia ?? '—'}</Text>
              </View>
            </View>

            {/* Indicadores rápidos — solo Grupos y Alumnos */}
            <Text style={styles.sectionTitle}>Resumen del día</Text>
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>5</Text>
                <Text style={styles.statLabel}>Grupos</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>142</Text>
                <Text style={styles.statLabel}>Alumnos</Text>
              </View>
            </View>
          </>
        );
    }
  };


  // ============================================================
  // BLOQUE 6: JSX PRINCIPAL — ESTRUCTURA DE LA PANTALLA
  // ============================================================
  // La pantalla tiene un <View> raíz con flex:1 (ocupa todo)
  // para poder apilar capas absolutas sobre el contenido.
  //
  // Capas de abajo hacia arriba:
  //
  //  [1] topBar (parte superior fija)
  //      Contiene el botón ☰ a la izquierda y el título centrado.
  //      El título cambia según la pestaña activa.
  //
  //  [2] ScrollView (contenido scrolleable)
  //      Llama a renderContent() → muestra la pestaña activa.
  //      Al fondo siempre aparece el botón "Cerrar Sesión".
  //
  //  [3] overlay (capa semitransparente, solo si menuOpen=true)
  //      Cubre toda la pantalla. Al tocarlo llama a closeMenu().
  //      zIndex: 10 → está ENCIMA del contenido pero DEBAJO del drawer.
  //
  //  [4] Animated.View (drawer lateral)
  //      Panel de 260px de ancho, posición absoluta izquierda.
  //      Se desliza con translateX controlado por drawerAnim.
  //      zIndex: 20 → está ENCIMA del overlay.
  //      Contiene: encabezado del maestro + 4 opciones de menú.
  // ============================================================
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>

      {/* ---- [1] BARRA SUPERIOR ---- */}
      {/* El título cambia dinámicamente según la pestaña activa.
          El spacer (View vacío de 44px) equilibra el botón hamburguesa
          para que el título quede centrado visualmente. */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={openMenu} style={styles.hamburger}>
          <View style={styles.bar} />
          <View style={styles.bar} />
          <View style={styles.bar} />
        </TouchableOpacity>

        <Text style={styles.topBarTitle} numberOfLines={1}>
          {activeTab === 'dashboard'
            ? `¡Hola, ${n}!`
            : activeTab === 'clases'
            ? 'Mis Clases'
            : activeTab === 'asistencias'
            ? 'Asistencias'
            : 'Calificaciones'}
        </Text>

        {/* Spacer para centrar el título */}
        <View style={{ width: 44 }} />
      </View>

      {/* ---- [2] CONTENIDO SCROLLEABLE ---- */}
      {/* paddingTop: 20 da espacio debajo de la topBar.
          El botón de Cerrar Sesión siempre aparece al final. */}
      <ScrollView contentContainerStyle={styles.container}>
        {renderContent()}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ---- [3] OVERLAY ---- */}
      {/* Solo existe en el árbol cuando menuOpen es true.
          Al tocar fuera del drawer, cierra el menú. */}
      {menuOpen && (
        <TouchableWithoutFeedback onPress={closeMenu}>
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>
      )}

      {/* ---- [4] DRAWER LATERAL ANIMADO ---- */}
      {/* Animated.View aplica { transform: [{ translateX: drawerAnim }] }
          lo que mueve todo el panel horizontalmente.
          Encabezado: nombre y número de empleado del maestro.
          Opciones: Inicio, Clases, Asistencias, Calificaciones.
          El item activo se resalta con borde guinda y fondo #1a1a1a. */}
      <Animated.View
        style={[styles.drawer, { transform: [{ translateX: drawerAnim }] }]}
      >
        {/* Encabezado del drawer — nombre completo + No. Empleado */}
        <View style={styles.drawerHeader}>
          <Text style={styles.drawerRole}>👨‍🏫 Maestro</Text>
          <Text style={styles.drawerName}>{n} {ap}</Text>
          <View style={styles.drawerBadge}>
            <Text style={styles.drawerBadgeText}>Emp. {numEmpleado}</Text>
          </View>
          {materia ? (
            <Text style={styles.drawerMateria}>{materia}</Text>
          ) : null}
        </View>

        {/* Opciones del menú */}
        {[
          { label: '🏠   Inicio',          key: 'dashboard'     },
          { label: '📚   Clases',           key: 'clases'        },
          { label: '📅   Asistencias',      key: 'asistencias'   },
          { label: '📊   Calificaciones',   key: 'calificaciones'},
        ].map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[
              styles.drawerItem,
              activeTab === item.key && styles.drawerItemActive,
            ]}
            onPress={() =>
              navigateTo(
                item.key as
                  | 'dashboard'
                  | 'clases'
                  | 'asistencias'
                  | 'calificaciones'
              )
            }
          >
            <Text
              style={[
                styles.drawerItemText,
                activeTab === item.key && styles.drawerItemTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </Animated.View>

    </View>
  );
}


// ============================================================
// BLOQUE 7: ESTILOS
// ============================================================
// Se conserva la paleta guinda #9e2323 del CBTis en toda la app.
//
// Grupos de estilos:
//
//  LAYOUT BASE
//    container    → padding general del ScrollView.
//    logoutButton / logoutText → botón de salida.
//
//  TARJETA MAESTRO (dashboard)
//    card         → contenedor con borde guinda izquierdo.
//    cardRole     → etiqueta "Maestro" en gris claro.
//    fullName     → nombre completo en blanco grande.
//    infoRow / label / value → fila de dato + valor.
//    sectionTitle → subtítulo de sección.
//    statsRow / statBox / statNum / statLabel → indicadores rápidos.
//
//  BARRA SUPERIOR
//    topBar       → fondo #111, padding para notch.
//    hamburger    → área táctil del botón ☰.
//    bar          → cada línea del ícono ☰ (color guinda).
//    topBarTitle  → título centrado.
//
//  DRAWER
//    overlay      → capa negra semitransparente (zIndex 10).
//    drawer       → panel lateral (zIndex 20, posición absoluta).
//    drawerHeader / drawerName / drawerControl → encabezado.
//    drawerItem / drawerItemActive → opción normal vs activa.
//    drawerItemText / drawerItemTextActive → texto normal vs activo.
//
//  PESTAÑAS (genérico)
//    tabContent / tabTitle / tabNote → envoltorio y título.
//
//  CLASES
//    classCard / classCardTop / classGroup / classSalon /
//    classMateria / classHorario → tarjetas de grupos.
//
//  ASISTENCIAS
//    summaryRow / summaryBox / summaryPresent / summaryAbsent /
//    summaryLate / summaryNum / summaryLabel → resumen de totales.
//    attendanceItem / attendanceName / attendanceStatus → filas.
//    statusPresent / statusAbsent / statusLate → colores de estado.
//
//  CALIFICACIONES
//    table / tableHeader / tableHeaderText / tableRow /
//    tableRowAlt / tableCell → estructura de la tabla.
//    promText / promAprobado / promReprobado → promedio coloreado.
// ============================================================
const styles = StyleSheet.create({

  // ---- Layout base ----
  container: {
    flexGrow: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    paddingBottom: 60,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  logoutButton: {
    marginTop: 40,
    padding: 20,
  },
  logoutText: {
    color: '#9e2323',
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },

  // ---- Tarjeta del maestro (dashboard) ----
  card: {
    width: '100%',
    backgroundColor: '#111',
    borderRadius: 15,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#9e2323',
    marginBottom: 30,
  },
  cardRole: {
    color: '#666',
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  fullName: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  label: {
    color: '#555',
    fontWeight: 'bold',
  },
  value: {
    color: '#fff',
  },
  sectionTitle: {
    color: '#666',
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    alignSelf: 'flex-start',
    marginBottom: 14,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderTopWidth: 2,
    borderTopColor: '#9e2323',
  },
  statNum: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
  },
  statLabel: {
    color: '#666',
    fontSize: 11,
    marginTop: 4,
    textAlign: 'center',
  },

  // ---- Barra superior ----
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#111',
    paddingTop: 50,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  hamburger: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    paddingLeft: 4,
  },
  bar: {
    width: 24,
    height: 2,
    backgroundColor: '#9e2323',
    borderRadius: 2,
    marginBottom: 5,
  },
  topBarTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
  },

  // ---- Overlay ----
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: SCREEN_WIDTH,
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.55)',
    zIndex: 10,
  },

  // ---- Drawer lateral ----
  drawer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: DRAWER_WIDTH,
    height: '100%',
    backgroundColor: '#111',
    zIndex: 20,
    paddingTop: 60,
    borderRightWidth: 1,
    borderRightColor: '#222',
  },
  drawerHeader: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
    marginBottom: 10,
  },
  drawerRole: {
    color: '#9e2323',
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  drawerName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  drawerBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#9e2323',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 6,
  },
  drawerBadgeText: {
    color: '#9e2323',
    fontSize: 12,
    fontWeight: '700',
  },
  drawerMateria: {
    color: '#666',
    fontSize: 12,
    marginTop: 2,
  },
  drawerItem: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  drawerItemActive: {
    borderLeftColor: '#9e2323',
    backgroundColor: '#1a1a1a',
  },
  drawerItemText: {
    color: '#aaa',
    fontSize: 15,
  },
  drawerItemTextActive: {
    color: '#fff',
    fontWeight: '700',
  },

  // ---- Contenedor genérico de pestañas ----
  tabContent: {
    width: '100%',
    paddingTop: 10,
  },
  tabTitle: {
    color: '#9e2323',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 20,
  },
  tabNote: {
    color: '#444',
    fontSize: 11,
    marginTop: 18,
    textAlign: 'center',
  },

  // ---- Clases ----
  classCard: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#9e2323',
  },
  classCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  classGroup: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
  },
  classSalon: {
    color: '#666',
    fontSize: 12,
  },
  classMateria: {
    color: '#9e2323',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  classHorario: {
    color: '#888',
    fontSize: 12,
  },

  // ---- Asistencias: resumen ----
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 16,
    gap: 8,
  },
  summaryBox: {
    flex: 1,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  summaryPresent: {
    backgroundColor: '#0d2e1a',
  },
  summaryAbsent: {
    backgroundColor: '#2e0d0d',
  },
  summaryLate: {
    backgroundColor: '#2e200d',
  },
  summaryNum: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
  },
  summaryLabel: {
    fontSize: 10,
    color: '#aaa',
    marginTop: 2,
  },

  // ---- Asistencias: lista de alumnos ----
  attendanceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111',
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
  },
  attendanceName: {
    color: '#ccc',
    fontSize: 13,
    flex: 1,
  },
  attendanceStatus: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    overflow: 'hidden',
    textAlign: 'center',
  },
  statusPresent: {
    color: '#4caf7d',
    backgroundColor: '#0d2e1a',
  },
  statusAbsent: {
    color: '#e05555',
    backgroundColor: '#2e0d0d',
  },
  statusLate: {
    color: '#f0b429',
    backgroundColor: '#2e200d',
  },

  // ---- Calificaciones: tabla ----
  table: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#222',
  },
  tableHeader: {
    backgroundColor: '#9e2323',
  },
  tableHeaderText: {
    color: '#fff',
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  tableRowAlt: {
    backgroundColor: '#1a1a1a',
  },
  tableCell: {
    color: '#ccc',
    fontSize: 13,
    flex: 1,
    textAlign: 'center',
  },
  promText: {
    fontWeight: '800',
    fontSize: 13,
  },
  promAprobado: {
    color: '#4caf7d',
  },
  promReprobado: {
    color: '#e05555',
  },
});