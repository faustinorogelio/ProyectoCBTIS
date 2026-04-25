// ============================================================
// BLOQUE 1: IMPORTACIONES
// Traes todas las herramientas necesarias para la pantalla.
// Animated → animación del drawer
// TouchableWithoutFeedback → cerrar drawer al tocar fuera
// Dimensions → obtener ancho de pantalla para el overlay
// ============================================================
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, TouchableWithoutFeedback, Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

// Ancho del panel lateral y ancho total de pantalla
const DRAWER_WIDTH = 260;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function DashboardMaestro() {

  // ============================================================
  // BLOQUE 2: ESTADOS
  // hasMounted → evita parpadeo negro al cargar con Expo Router
  // menuOpen   → controla si el drawer está abierto o cerrado
  // activeTab  → qué pestaña está activa en este momento
  // drawerAnim → valor animado que mueve el panel (-260 = oculto)
  // ============================================================
  const [hasMounted, setHasMounted] = useState(false);
  const [menuOpen,   setMenuOpen]   = useState(false);
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'clases' | 'asistencias' | 'calificaciones'
  >('dashboard');
  const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  // ============================================================
  // BLOQUE 3: PARÁMETROS DE RUTA
  // Recibe los datos del maestro que mandó el Login.
  // Cada uno tiene fallbacks (??) por si el Login usa
  // nombres distintos de parámetros.
  // inicial → primera letra del nombre para el avatar circular
  // ============================================================
  const params      = useLocalSearchParams();
  const rawEmpleado = params.numEmpleado ?? params.id_empleado ?? params.id ?? '';
  const numEmpleado = Array.isArray(rawEmpleado) ? rawEmpleado[0] : rawEmpleado;
  const rawNombre   = params.nombre ?? params.name ?? params.n ?? '';
  const n           = Array.isArray(rawNombre) ? rawNombre[0] : String(rawNombre);
  const rawApellido = params.apellido ?? params.apellidos ?? params.ap ?? '';
  const ap          = Array.isArray(rawApellido) ? rawApellido[0] : String(rawApellido);
  const rawMateria  = params.materia ?? params.asignatura ?? '';
  const materia     = Array.isArray(rawMateria) ? rawMateria[0] : String(rawMateria) || undefined;
  const router      = useRouter();

  // Primera letra del nombre en mayúscula para mostrar en el avatar
  const inicial = n ? String(n).charAt(0).toUpperCase() : '?';

  // ============================================================
  // BLOQUE 4: EFECTO DE MONTAJE
  // Se ejecuta una sola vez al abrir la pantalla (por el []).
  // Pone hasMounted en true para mostrar el contenido real.
  // Mientras no haya montado muestra pantalla negra vacía
  // para evitar el flash blanco de Expo Router.
  // ============================================================
  useEffect(() => { setHasMounted(true); }, []);
  if (!hasMounted) return <View style={{ flex: 1, backgroundColor: '#0a0a0a' }} />;

  // ============================================================
  // BLOQUE 5: FUNCIONES DEL DRAWER (MENÚ HAMBURGUESA)
  // openMenu  → mueve el panel de -260 a 0 (entra desde la izquierda)
  // closeMenu → mueve el panel de 0 a -260 (sale hacia la izquierda)
  //             y al terminar la animación desactiva menuOpen
  // navigateTo → cambia la pestaña activa y cierra el drawer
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

  const navigateTo = (tab: 'dashboard' | 'clases' | 'asistencias' | 'calificaciones') => {
    setActiveTab(tab);
    closeMenu();
  };

  // ============================================================
  // BLOQUE 6: CONTENIDO POR PESTAÑA (renderContent)
  // Switch que devuelve el JSX correcto según activeTab.
  // Cada case renderiza una sección diferente:
  //   clases         → tarjetas de grupos con horario y salón
  //   asistencias    → resumen + lista de alumnos con estado
  //   calificaciones → tabla con parciales y promedio coloreado
  //   default        → dashboard principal (hero + grid stats)
  // ============================================================
  const renderContent = () => {
    switch (activeTab) {

      // ── CLASES ──
      // Lista de tarjetas, una por grupo.
      // Cada tarjeta muestra grupo, salón, materia y horario.
      case 'clases':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>📚  Mis Clases</Text>
            {[
              { grupo: '3°A', materia: materia ?? 'Programación', horario: 'Lun–Mié–Vie  7:00–9:00',  salon: 'Aula 12' },
              { grupo: '3°B', materia: materia ?? 'Programación', horario: 'Mar–Jue       7:00–9:00',  salon: 'Aula 12' },
              { grupo: '4°A', materia: materia ?? 'Programación', horario: 'Lun–Mié       9:00–11:00', salon: 'Lab. Cómputo' },
              { grupo: '4°B', materia: materia ?? 'Programación', horario: 'Mar–Jue       9:00–11:00', salon: 'Lab. Cómputo' },
              { grupo: '5°A', materia: materia ?? 'Programación', horario: 'Vie           7:00–10:00', salon: 'Aula 15' },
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
            <Text style={styles.tabNote}>* Datos de ejemplo.</Text>
          </View>
        );

      // ── ASISTENCIAS ──
      // Primero calcula cuántos presentes, ausentes y tardanzas hay.
      // Muestra 3 cajas de resumen con colores (verde/rojo/naranja).
      // Luego lista cada alumno con su estado coloreado como pill.
      case 'asistencias':
        const asistencias = [
          { nombre: 'García López, Ana',       estado: 'Presente' },
          { nombre: 'Martínez Ruiz, Carlos',   estado: 'Tardanza' },
          { nombre: 'Pérez Torres, Diana',     estado: 'Presente' },
          { nombre: 'López Hernández, Emilio', estado: 'Ausente'  },
          { nombre: 'Ramírez Cruz, Fernanda',  estado: 'Presente' },
          { nombre: 'Sánchez Morales, Gael',   estado: 'Presente' },
          { nombre: 'Torres Ávila, Hana',      estado: 'Ausente'  },
        ];
        const presentes = asistencias.filter(a => a.estado === 'Presente').length;
        const ausentes  = asistencias.filter(a => a.estado === 'Ausente').length;
        const tardanzas = asistencias.filter(a => a.estado === 'Tardanza').length;
        return (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>📅  Asistencias – Hoy</Text>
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
            {asistencias.map((item, i) => (
              <View key={i} style={styles.attendanceItem}>
                <Text style={styles.attendanceName}>{item.nombre}</Text>
                <Text style={[styles.attendanceStatus,
                  item.estado === 'Presente' ? styles.statusPresent :
                  item.estado === 'Ausente'  ? styles.statusAbsent  : styles.statusLate]}>
                  {item.estado}
                </Text>
              </View>
            ))}
            <Text style={styles.tabNote}>* Datos de ejemplo.</Text>
          </View>
        );

      // ── CALIFICACIONES ──
      // Tabla con encabezado guinda y filas alternadas.
      // Calcula el promedio de P1+P2+P3 y lo colorea verde
      // si es ≥7 (aprobado) o rojo si es reprobatorio.
      case 'calificaciones':
        const alumnos = [
          { nombre: 'García López, Ana',      p1: 9,  p2: 10, p3: 9  },
          { nombre: 'Martínez Ruiz, Carlos',  p1: 7,  p2: 6,  p3: 8  },
          { nombre: 'Pérez Torres, Diana',    p1: 10, p2: 9,  p3: 10 },
          { nombre: 'López Hdz., Emilio',     p1: 5,  p2: 6,  p3: 5  },
          { nombre: 'Ramírez Cruz, Fernanda', p1: 8,  p2: 9,  p3: 8  },
          { nombre: 'Sánchez Mor., Gael',     p1: 7,  p2: 7,  p3: 8  },
          { nombre: 'Torres Ávila, Hana',     p1: 6,  p2: 5,  p3: 7  },
        ];
        return (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>📊  Calificaciones</Text>
            <View style={styles.table}>
              <View style={[styles.tableRow, styles.tableHeader]}>
                <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2 }]}>Alumno</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText]}>P1</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText]}>P2</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText]}>P3</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText]}>Prom.</Text>
              </View>
              {alumnos.map((item, i) => {
                const prom     = ((item.p1 + item.p2 + item.p3) / 3).toFixed(1);
                const aprobado = parseFloat(prom) >= 7;
                return (
                  <View key={i} style={[styles.tableRow, i % 2 === 0 && styles.tableRowAlt]}>
                    <Text style={[styles.tableCell, { flex: 2, fontSize: 12 }]}>{item.nombre}</Text>
                    <Text style={styles.tableCell}>{item.p1}</Text>
                    <Text style={styles.tableCell}>{item.p2}</Text>
                    <Text style={styles.tableCell}>{item.p3}</Text>
                    <Text style={[styles.tableCell, styles.promText,
                      aprobado ? styles.promAprobado : styles.promReprobado]}>
                      {prom}
                    </Text>
                  </View>
                );
              })}
            </View>
            <Text style={styles.tabNote}>* Datos de ejemplo.</Text>
          </View>
        );

      // ── DASHBOARD PRINCIPAL ──
      // Pantalla de inicio con dos secciones:
      // 1. heroSection → avatar + datos del maestro (pantalla dividida)
      // 2. statsGrid   → 4 tarjetas de estadísticas en grid 2x2
      default:
        return (
          <>
            {/* ── Hero: pantalla dividida ──
                flexDirection row → avatar izquierda, datos derecha
                heroBg y heroBg2 → círculos decorativos semitransparentes */}
            <View style={styles.heroSection}>
              <View style={styles.heroBg} />
              <View style={styles.heroBg2} />

              {/* Avatar circular con inicial del nombre del maestro.
                  avatarBadge → punto verde de "activo" en la esquina */}
              <View style={styles.avatarWrap}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarLetter}>{inicial}</Text>
                </View>
                <View style={styles.avatarBadge} />
              </View>

              {/* Datos del maestro a la derecha del avatar.
                  pillEmp → número de empleado con borde guinda
                  pillMat → nombre de la materia en gris */}
              <View style={styles.heroText}>
                <Text style={styles.heroTag}>👨‍🏫 Personal Docente</Text>
                <Text style={styles.heroName}>{n}{'\n'}{ap}</Text>
                <View style={styles.pillsRow}>
                  <View style={styles.pillEmp}>
                    <Text style={styles.pillEmpText}>Emp. {numEmpleado}</Text>
                  </View>
                  <View style={styles.pillMat}>
                    <Text style={styles.pillMatText}>{materia ?? '—'}</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* ── Grid 2x2 de estadísticas ──
                Cada tarjeta tiene: icono, número grande en itálica,
                label pequeño y una barra de color arriba distinta:
                guinda=grupos, azul=alumnos, verde=asistencia, dorado=promedio */}
            <View style={styles.statsGrid}>
              <View style={[styles.statCard, styles.statRed]}>
                <Text style={styles.statIcon}>👥</Text>
                <Text style={styles.statNum}>5</Text>
                <Text style={styles.statLabel}>Grupos</Text>
              </View>
              <View style={[styles.statCard, styles.statBlue]}>
                <Text style={styles.statIcon}>🎓</Text>
                <Text style={styles.statNum}>142</Text>
                <Text style={styles.statLabel}>Alumnos</Text>
              </View>
              <View style={[styles.statCard, styles.statGreen]}>
                <Text style={styles.statIcon}>📅</Text>
                <Text style={styles.statNum}>87%</Text>
                <Text style={styles.statLabel}>Asistencia hoy</Text>
              </View>
              <View style={[styles.statCard, styles.statGold]}>
                <Text style={styles.statIcon}>📊</Text>
                <Text style={styles.statNum}>8.4</Text>
                <Text style={styles.statLabel}>Promedio gral.</Text>
              </View>
            </View>
          </>
        );
    }
  };

  // ============================================================
  // BLOQUE 7: JSX PRINCIPAL
  // Estructura de capas de abajo hacia arriba:
  // [1] topBar      → barra superior fija con hamburguesa y label
  // [2] ScrollView  → contenido scrolleable (renderContent + logout)
  // [3] overlay     → capa oscura semitransparente al abrir drawer
  // [4] Animated.View → panel lateral que se desliza
  // ============================================================
  return (
    <View style={{ flex: 1, backgroundColor: '#0a0a0a' }}>

      {/* ── [1] BARRA SUPERIOR ──
          Hamburguesa a la izquierda abre el drawer.
          Label "CBTis 149" centrado en guinda.
          View vacío de 44px a la derecha equilibra el layout. */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={openMenu} style={styles.hamburger}>
          <View style={styles.bar} />
          <View style={styles.bar} />
          <View style={styles.bar} />
        </TouchableOpacity>
        <Text style={styles.topBarLabel}>CBTis 149</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* ── [2] CONTENIDO SCROLLEABLE ──
          renderContent() devuelve el JSX de la pestaña activa.
          El botón cerrar sesión siempre aparece al final
          y lleva de vuelta al index (pantalla de roles). */}
      <ScrollView contentContainerStyle={styles.container}>
        {renderContent()}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.logoutText}>CERRAR SESIÓN</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ── [3] OVERLAY ──
          Solo existe cuando menuOpen es true.
          Capa negra semitransparente encima del contenido.
          Al tocarla llama a closeMenu() para cerrar el drawer. */}
      {menuOpen && (
        <TouchableWithoutFeedback onPress={closeMenu}>
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>
      )}

      {/* ── [4] DRAWER LATERAL ANIMADO ──
          translateX controlado por drawerAnim:
            -260 → oculto fuera de pantalla
              0  → visible
          Encabezado con nombre y badge de empleado.
          4 opciones de menú, la activa se resalta con
          borde guinda izquierdo y fondo rojizo oscuro. */}
      <Animated.View style={[styles.drawer, { transform: [{ translateX: drawerAnim }] }]}>
        <View style={styles.drawerHeader}>
          <Text style={styles.drawerRole}>👨‍🏫 Maestro</Text>
          <Text style={styles.drawerName}>{n} {ap}</Text>
          <View style={styles.drawerBadge}>
            <Text style={styles.drawerBadgeText}>Emp. {numEmpleado}</Text>
          </View>
          {materia ? <Text style={styles.drawerMateria}>{materia}</Text> : null}
        </View>
        {[
          { label: '🏠   Inicio',        key: 'dashboard'      },
          { label: '📚   Clases',         key: 'clases'         },
          { label: '📅   Asistencias',    key: 'asistencias'    },
          { label: '📊   Calificaciones', key: 'calificaciones' },
        ].map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[styles.drawerItem, activeTab === item.key && styles.drawerItemActive]}
            onPress={() => navigateTo(item.key as any)}
          >
            <Text style={[styles.drawerItemText, activeTab === item.key && styles.drawerItemTextActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </Animated.View>

    </View>
  );
}

// ============================================================
// BLOQUE 8: ESTILOS
// ============================================================
const styles = StyleSheet.create({

  // ── Layout base del ScrollView ──
  container: {
    flexGrow: 1,
    backgroundColor: '#0a0a0a',
    paddingBottom: 60,
  },

  // ── Barra superior ──
  // paddingTop: 50 → espacio para el notch del teléfono
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0a0a0a',
    paddingTop: 50,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  // Label "CBTis 149" centrado con letras separadas en guinda
  topBarLabel: {
    fontSize: 10,
    letterSpacing: 4,
    color: '#9e2323',
    textTransform: 'uppercase',
    flex: 1,
    textAlign: 'center',
  },
  hamburger: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    paddingLeft: 4,
  },
  // Cada línea del ícono ☰ en guinda
  bar: {
    width: 22,
    height: 2,
    backgroundColor: '#9e2323',
    borderRadius: 2,
    marginBottom: 5,
  },

  // ── Hero section — pantalla dividida ──
  // flexDirection: row → avatar izquierda, texto derecha
  // Fondo con tinte rojizo oscuro para diferenciarlo del resto
  heroSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 22,
    backgroundColor: '#0f0808',
    borderBottomWidth: 1,
    borderBottomColor: '#1e1212',
    gap: 18,
    position: 'relative',
    overflow: 'hidden',
  },
  // Círculo decorativo grande en esquina superior derecha
  heroBg: {
    position: 'absolute',
    top: -50, right: -50,
    width: 160, height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(158,35,35,0.06)',
  },
  // Círculo decorativo pequeño en esquina inferior izquierda
  heroBg2: {
    position: 'absolute',
    bottom: -30, left: 0,
    width: 90, height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(158,35,35,0.04)',
  },

  // ── Avatar circular ──
  // Círculo guinda con la inicial del nombre del maestro
  avatarWrap: {
    position: 'relative',
    flexShrink: 0,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#9e2323',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#c43030',
  },
  avatarLetter: {
    fontSize: 30,
    fontWeight: '900',
    color: '#fff',
    fontStyle: 'italic',
  },
  // Punto verde en esquina inferior derecha del avatar = "activo"
  avatarBadge: {
    position: 'absolute',
    bottom: 2, right: 2,
    width: 14, height: 14,
    borderRadius: 7,
    backgroundColor: '#4caf7d',
    borderWidth: 2,
    borderColor: '#0f0808',
  },

  // ── Texto del maestro (derecha del avatar) ──
  heroText: { flex: 1 },
  heroTag: {
    fontSize: 9,
    letterSpacing: 2,
    color: '#9e2323',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  // Nombre en grande e itálica, dos líneas (nombre + apellido)
  heroName: {
    fontSize: 20,
    fontWeight: '900',
    color: '#fff',
    fontStyle: 'italic',
    lineHeight: 22,
    marginBottom: 12,
  },
  // Fila de pills (empleado y materia)
  pillsRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  // Pill de número de empleado — borde y texto guinda
  pillEmp: {
    backgroundColor: '#1a0a0a',
    borderWidth: 1,
    borderColor: '#9e2323',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pillEmpText: {
    color: '#9e2323',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  // Pill de materia — borde y texto gris discreto
  pillMat: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pillMatText: {
    color: '#555',
    fontSize: 10,
    letterSpacing: 1,
  },

  // ── Grid 2x2 de estadísticas ──
  // flexWrap: wrap con width: '47%' crea el grid de 2 columnas
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 10,
  },
  // Tarjeta base de cada estadística
  statCard: {
    width: '47%',
    backgroundColor: '#111',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    overflow: 'hidden',
  },
  // Barra de color de 2px arriba de cada tarjeta según tipo
  statRed:   { borderTopColor: '#9e2323', borderTopWidth: 2 },
  statBlue:  { borderTopColor: '#2c3e50', borderTopWidth: 2 },
  statGreen: { borderTopColor: '#1a6b3c', borderTopWidth: 2 },
  statGold:  { borderTopColor: '#8a6800', borderTopWidth: 2 },
  statIcon: { fontSize: 20, marginBottom: 8 },
  // Número grande en itálica — lo más llamativo de la tarjeta
  statNum: {
    fontSize: 30,
    fontWeight: '900',
    color: '#fff',
    fontStyle: 'italic',
    lineHeight: 32,
  },
  statLabel: {
    fontSize: 9,
    letterSpacing: 2,
    color: '#555',
    textTransform: 'uppercase',
    marginTop: 4,
  },

  // ── Botón cerrar sesión ──
  // Discreto con solo borde, no compite visualmente con el contenido
  logoutButton: {
    marginHorizontal: 16,
    marginTop: 8,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    borderRadius: 8,
    alignItems: 'center',
  },
  logoutText: {
    color: '#333',
    fontSize: 10,
    letterSpacing: 3,
    textTransform: 'uppercase',
  },

  // ── Overlay ──
  // Capa semitransparente encima del contenido, debajo del drawer
  overlay: {
    position: 'absolute',
    top: 0, left: 0,
    width: SCREEN_WIDTH,
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.65)',
    zIndex: 10,
  },

  // ── Drawer lateral ──
  // Panel de 260px, posición absoluta, encima del overlay (zIndex 20)
  drawer: {
    position: 'absolute',
    top: 0, left: 0,
    width: DRAWER_WIDTH,
    height: '100%',
    backgroundColor: '#0d0d0d',
    zIndex: 20,
    paddingTop: 60,
    borderRightWidth: 1,
    borderRightColor: '#1a1a1a',
  },
  // Encabezado del drawer con nombre y badge de empleado
  drawerHeader: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
    marginBottom: 10,
  },
  drawerRole: { color: '#9e2323', fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 },
  drawerName: { color: '#fff', fontSize: 16, fontWeight: '900', fontStyle: 'italic', marginBottom: 10 },
  drawerBadge: { alignSelf: 'flex-start', backgroundColor: '#1a0a0a', borderWidth: 1, borderColor: '#9e2323', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3, marginBottom: 6 },
  drawerBadgeText: { color: '#9e2323', fontSize: 11, fontWeight: '700' },
  drawerMateria: { color: '#555', fontSize: 12, marginTop: 2 },
  // Opción del menú — borderLeft transparente por defecto
  drawerItem: { paddingVertical: 16, paddingHorizontal: 20, borderLeftWidth: 3, borderLeftColor: 'transparent' },
  // Opción activa — borde guinda y fondo rojizo oscuro
  drawerItemActive: { borderLeftColor: '#9e2323', backgroundColor: '#1a0a0a' },
  drawerItemText: { color: '#555', fontSize: 14 },
  drawerItemTextActive: { color: '#fff', fontWeight: '700' },

  // ── Pestañas genéricas ──
  tabContent: { width: '100%', padding: 20 },
  tabTitle: { color: '#9e2323', fontSize: 20, fontWeight: '700', marginBottom: 20 },
  tabNote: { color: '#333', fontSize: 11, marginTop: 18, textAlign: 'center' },

  // ── Clases ──
  classCard: { backgroundColor: '#111', borderRadius: 12, padding: 16, marginBottom: 10, borderLeftWidth: 3, borderLeftColor: '#9e2323' },
  classCardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  classGroup: { color: '#fff', fontWeight: '800', fontSize: 16 },
  classSalon: { color: '#555', fontSize: 12 },
  classMateria: { color: '#9e2323', fontSize: 13, fontWeight: '600', marginBottom: 6 },
  classHorario: { color: '#777', fontSize: 12 },

  // ── Asistencias ──
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 16, gap: 8 },
  summaryBox: { flex: 1, borderRadius: 10, padding: 12, alignItems: 'center' },
  summaryPresent: { backgroundColor: '#0d2e1a' },
  summaryAbsent: { backgroundColor: '#2e0d0d' },
  summaryLate: { backgroundColor: '#2e200d' },
  summaryNum: { fontSize: 22, fontWeight: '800', color: '#fff' },
  summaryLabel: { fontSize: 10, color: '#aaa', marginTop: 2 },
  attendanceItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#111', borderRadius: 10, padding: 14, marginBottom: 8 },
  attendanceName: { color: '#ccc', fontSize: 13, flex: 1 },
  attendanceStatus: { fontSize: 11, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, overflow: 'hidden', textAlign: 'center' },
  statusPresent: { color: '#4caf7d', backgroundColor: '#0d2e1a' },
  statusAbsent: { color: '#e05555', backgroundColor: '#2e0d0d' },
  statusLate: { color: '#f0b429', backgroundColor: '#2e200d' },

  // ── Calificaciones ──
  table: { width: '100%', borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#1a1a1a' },
  tableHeader: { backgroundColor: '#9e2323' },
  tableHeaderText: { color: '#fff', fontWeight: '700' },
  tableRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 11, paddingHorizontal: 12, alignItems: 'center' },
  tableRowAlt: { backgroundColor: '#111' },
  tableCell: { color: '#ccc', fontSize: 13, flex: 1, textAlign: 'center' },
  promText: { fontWeight: '800', fontSize: 13 },
  promAprobado: { color: '#4caf7d' },
  promReprobado: { color: '#e05555' },
});