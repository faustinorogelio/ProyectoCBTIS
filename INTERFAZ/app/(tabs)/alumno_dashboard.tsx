// ============================================================
// BLOQUE 1: IMPORTACIONES
// ============================================================
// Se añaden: Animated (para la animación del drawer),
// TouchableWithoutFeedback (para cerrar el menú tocando fuera),
// Dimensions (para obtener el ancho de la pantalla),
// useRef (para controlar la animación sin re-renders).
// ============================================================
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  TouchableWithoutFeedback,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

// Ancho del drawer lateral y ancho total de pantalla
const DRAWER_WIDTH = 260;
const { width: SCREEN_WIDTH } = Dimensions.get('window');


// ============================================================
// BLOQUE 2: ESTADO Y PARÁMETROS
// ============================================================
// Se añaden 3 nuevos estados al componente:
//   - menuOpen: controla si el drawer está visible o no.
//   - activeTab: guarda qué pestaña está activa actualmente
//     ('dashboard', 'boleta', 'horario' o 'registros').
//   - drawerAnim: valor de animación que mueve el drawer
//     de izquierda (-260px, oculto) a 0px (visible).
// Los parámetros de ruta son exactamente los mismos que antes.
// ============================================================
export default function DashboardAlumno() {
  const [hasMounted, setHasMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);



  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'boleta' | 'horario' | 'registros' | 'asistencia'
  >('dashboard');
  const [aleatorio, setAleatorio] = useState('');

  // Empieza fuera de pantalla (a la izquierda)
  const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  const params = useLocalSearchParams();
  const numControl = Array.isArray(params.numControl)
    ? params.numControl[0]
    : params.numControl;
  const nombre = Array.isArray(params.nombre) ? params.nombre[0] : params.nombre;
  
  const grado = Array.isArray(params.grado) ? params.grado[0] : params.grado;
  const turno = Array.isArray(params.turno) ? params.turno[0] : params.turno;

  const grupo = Array.isArray(params.grupo) ? params.grupo[0] : params.grupo;
  const apellido_paterno = Array.isArray(params.apellido_pat)
    ? params.apellido_paterno[0]
    : params.apellido_paterno;
  
  const apellido_materno = Array.isArray(params.apellido_mat)
    ? params.apellido_mat[0]
    : params.apellido_mat;
  const [enPlantel, setenPlantel] = useState(params.activo === '0');
  const router = useRouter();

  


  // ============================================================
  // BLOQUE 3: EFECTOS
  // ============================================================
  // Sin cambios respecto al original.
  // El useEffect que activa hasMounted evita un parpadeo
  // inicial al cargar la pantalla con Expo Router.
  // ============================================================


  useEffect(() => {
    const nuevoCodigo = Math.random().toString(36).substring(2, 8).toUpperCase();
    setAleatorio(nuevoCodigo);
    setHasMounted(true);
  }, []);

  if (!hasMounted) {
    return <View style={{ flex: 1, backgroundColor: '#000' }} />;
  }

  const qrUrl = `https://proyectocbtis-production.up.railway.app/api/get_qr/${numControl}/${aleatorio}`;


  // ============================================================
  // BLOQUE 4: FUNCIONES DEL MENÚ HAMBURGUESA
  // ============================================================
  // openMenu: desliza el drawer hacia adentro (de -260 a 0)
  //   usando una animación de 300ms y activa el overlay.
  // closeMenu: desliza el drawer hacia afuera (de 0 a -260)
  //   y al terminar la animación desactiva el overlay.
  // navigateTo: cambia la pestaña activa y cierra el menú.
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
    tab: 'dashboard' | 'boleta' | 'horario' | 'registros' | 'entrada'
  ) => {


    if (tab === "entrada"){
      // 1. Cerramos el menú antes de irnos
      closeMenu();
      
      // 2. Navegamos al nuevo archivo (asumiendo que se llama asistencia.tsx)
      // Pasamos los parámetros necesarios para que la nueva pantalla sepa quién es el alumno
      router.push({
        pathname: '/logAsistencia' as any,
        params: { 
          id: params.id,
          nombre: nombre, 
          apellido_paterno: apellido_paterno,
          apellido_materno: apellido_materno,
          grado: grado,
          grupo: grupo,
          numControl: numControl,
          activo: enPlantel ? '1' : '0' 
        }
      });




    } else {

      setActiveTab(tab);
      closeMenu();
    }
  };


  // ============================================================
  // BLOQUE 5: CONTENIDO DE CADA PESTAÑA (renderContent)
  // ============================================================
  // Esta función decide QUÉ mostrar según activeTab:
  //
  //  'boleta'    → Tabla de calificaciones con 5 materias de ejemplo.
  //  'horario'   → Lista de días con las materias y horas del ejemplo.
  //  'registros' → Lista de asistencias con estado (Presente/Ausente/Tardanza)
  //                y código de colores: verde, rojo, amarillo.
  //  'dashboard' → Vista original: tarjeta de info + código QR.
  //
  // Todos tienen una nota al pie aclarando que son datos de ejemplo.
  // ============================================================
  const renderContent = () => {
    switch (activeTab) {

      // ---------- BOLETA ----------
      case 'boleta':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>📋  Boleta de Calificaciones</Text>
            <View style={styles.table}>
              <View style={[styles.tableRow, styles.tableHeader]}>
                <Text style={[styles.tableCell, styles.tableHeaderText]}>Materia</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText]}>Calificación</Text>
              </View>
              {[
                { materia: 'Matemáticas', cal: '9.5' },
                { materia: 'Física', cal: '8.8' },
                { materia: 'Programación', cal: '10.0' },
                { materia: 'Inglés', cal: '9.2' },
                { materia: 'Historia', cal: '8.5' },
              ].map((item, i) => (
                <View
                  key={i}
                  style={[styles.tableRow, i % 2 === 0 && styles.tableRowAlt]}
                >
                  <Text style={styles.tableCell}>{item.materia}</Text>
                  <Text style={[styles.tableCell, styles.calText]}>
                    {item.cal}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={styles.tabNote}>
              * Datos de ejemplo. Próximamente conectado al sistema.
            </Text>
          </View>
        );

      // ---------- HORARIO ----------
      case 'horario':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>🕐  Horario de Clases</Text>
            {[
              { dia: 'Lunes',     clases: ['Matemáticas  7:00–9:00', 'Física  9:00–11:00'] },
              { dia: 'Martes',    clases: ['Programación  7:00–9:00', 'Inglés  11:00–13:00'] },
              { dia: 'Miércoles', clases: ['Historia  8:00–10:00', 'Matemáticas  10:00–12:00'] },
              { dia: 'Jueves',    clases: ['Física  7:00–9:00', 'Programación  9:00–11:00'] },
              { dia: 'Viernes',   clases: ['Inglés  7:00–9:00', 'Historia  9:00–11:00'] },
            ].map((item, i) => (
              <View key={i} style={styles.scheduleItem}>
                <Text style={styles.scheduleDay}>{item.dia}</Text>
                <View>
                  {item.clases.map((c, j) => (
                    <Text key={j} style={styles.scheduleClass}>• {c}</Text>
                  ))}
                </View>
              </View>
            ))}
            <Text style={styles.tabNote}>
              * Horario de ejemplo. Próximamente conectado al sistema.
            </Text>
          </View>
        );

      // ---------- REGISTROS ----------
      case 'registros':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.tabTitle}>📅  Registros de Asistencia</Text>
            {[
              { fecha: '14 Abr 2026', estado: 'Presente',  hora: '7:02 AM' },
              { fecha: '13 Abr 2026', estado: 'Presente',  hora: '7:15 AM' },
              { fecha: '10 Abr 2026', estado: 'Ausente',   hora: '---'     },
              { fecha: '09 Abr 2026', estado: 'Presente',  hora: '6:58 AM' },
              { fecha: '08 Abr 2026', estado: 'Tardanza',  hora: '7:45 AM' },
            ].map((item, i) => (
              <View key={i} style={styles.recordItem}>
                <Text style={styles.recordDate}>{item.fecha}</Text>
                <Text
                  style={[
                    styles.recordStatus,
                    item.estado === 'Presente'
                      ? styles.statusPresent
                      : item.estado === 'Ausente'
                      ? styles.statusAbsent
                      : styles.statusLate,
                  ]}
                >
                  {item.estado}
                </Text>
                <Text style={styles.recordTime}>{item.hora}</Text>
              </View>
            ))}
            <Text style={styles.tabNote}>
              * Registros de ejemplo. Próximamente conectado al sistema.
            </Text>
          </View>
        );

      // ---------- DASHBOARD (pantalla principal original) ----------
      default:
        return (
          <>
            <View style={styles.card}>
              <View style={styles.infoRow}>
                <Text style={styles.label}>Grupo:</Text>
                <Text style={styles.value}>{grupo}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.label}>No. Control:</Text>
                <Text style={styles.value}>{numControl}</Text>
              </View>
              <Text style={styles.fullName}>{nombre} {apellido_paterno} {apellido_materno}</Text>
            </View>

            <View style={styles.qrSection}>
              <Text style={styles.qrInstruction}>
                Presenta este código para tu asistencia
              </Text>
              <View style={styles.qrWrapper}>
                <Image
                  source={{ uri: qrUrl }}
                  style={styles.qrImage}
                  key={numControl}
                />
              </View>
            </View>
          </>
        );
    }
  };


  // ============================================================
  // BLOQUE 6: JSX PRINCIPAL — ESTRUCTURA DE LA PANTALLA
  // ============================================================
  // Se reemplaza el <ScrollView> raíz por un <View> raíz con
  // flex:1 para poder colocar encima el drawer y el overlay
  // como capas absolutas.
  //
  // Estructura de capas (de abajo a arriba):
  //   1. topBar   → barra superior fija con botón ☰ y título.
  //   2. ScrollView → contenido de la pestaña activa.
  //   3. overlay  → fondo semitransparente (solo si menuOpen).
  //   4. drawer   → panel lateral animado.
  // ============================================================
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>

      {/* ----- BLOQUE 6a: BARRA SUPERIOR CON BOTÓN HAMBURGUESA ----- */}
      {/* Contiene: ☰ a la izquierda, título centrado, espacio vacío
          a la derecha para equilibrar visualmente. El título cambia
          según la pestaña activa. */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={openMenu} style={styles.hamburger}>
          <View style={styles.bar} />
          <View style={styles.bar} />
          <View style={styles.bar} />
        </TouchableOpacity>

        <Text style={styles.topBarTitle} numberOfLines={1}>
          {activeTab === 'dashboard'
            ? `¡Hola, ${nombre}!`
            : activeTab === 'boleta'
            ? 'Boleta'
            : activeTab === 'horario'
            ? 'Horario'
            : activeTab === 'registros'
            ? 'Registros'
            : 'Asistencia'}
        </Text>

        {/* Spacer para centrar el título */}
        <View style={{ width: 44 }} />
      </View>

      {/* ----- BLOQUE 6b: ÁREA DE CONTENIDO SCROLLEABLE ----- */}
      {/* Llama a renderContent() para mostrar la pestaña activa.
          El botón de Cerrar Sesión siempre aparece al fondo. */}
      <ScrollView contentContainerStyle={styles.container}>
        {renderContent()}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ----- BLOQUE 6c: OVERLAY (fondo oscuro) ----- */}
      {/* Solo se renderiza cuando menuOpen === true.
          Al tocar sobre él se llama a closeMenu() para cerrar
          el drawer sin necesidad de presionar un botón. */}
      {menuOpen && (
        <TouchableWithoutFeedback onPress={closeMenu}>
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>
      )}

      {/* ----- BLOQUE 6d: DRAWER LATERAL ANIMADO ----- */}
      {/* Animated.View aplica la transformación translateX
          controlada por drawerAnim para deslizar el panel.
          Contiene: encabezado con nombre/control + 4 opciones
          del menú (Inicio, Boleta, Horario, Registros).
          El item activo se resalta con borderLeft guinda. */}
      <Animated.View
        style={[styles.drawer, { transform: [{ translateX: drawerAnim }] }]}
      >
        {/* Encabezado del drawer */}
        <View style={styles.drawerHeader}>
          <Text style={styles.drawerName}>{nombre} {apellido_paterno} {apellido_materno}</Text>
          <Text style={styles.drawerControl}>{numControl} · {grupo}</Text>
        </View>

        {/* Opciones del menú */}
        {[
          { label: '🏠   Inicio',      key: 'dashboard' },
          { label: '📋   Boleta',      key: 'boleta'    },
          { label: '🕐   Horario',     key: 'horario'   },
          { label: '📅   Registros',   key: 'registros' },
          { label: '✅   Asistencia',  key: 'asistencia' },
        ].map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[
              styles.drawerItem,
              activeTab === item.key && styles.drawerItemActive,
            ]}
            onPress={() =>
              navigateTo(
                item.key as any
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
// Se mantienen todos los estilos originales y se añaden:
//
//  topBar / hamburger / bar / topBarTitle  → barra superior
//  overlay                                  → fondo oscuro del drawer
//  drawer / drawerHeader / drawerName /
//    drawerControl / drawerItem /
//    drawerItemActive / drawerItemText /
//    drawerItemTextActive                   → panel lateral
//
//  tabContent / tabTitle / tabNote          → contenedor genérico de pestañas
//  table / tableHeader / tableHeaderText /
//    tableRow / tableRowAlt / tableCell /
//    calText                                → estilos de boleta
//  scheduleItem / scheduleDay / scheduleClass → estilos de horario
//  recordItem / recordDate / recordStatus /
//    recordTime / statusPresent /
//    statusAbsent / statusLate              → estilos de registros
// ============================================================
const styles = StyleSheet.create({

  // ---- Estilos originales (sin cambios) ----
  container: {
    flexGrow: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    paddingBottom: 60,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  greeting: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#9e2323',
  },
  subtitle: {
    color: '#666',
    fontSize: 14,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  card: {
    width: '100%',
    backgroundColor: '#111',
    borderRadius: 15,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#9e2323',
    marginBottom: 40,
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
  fullName: {
    color: '#fff',
    fontSize: 18,
    marginTop: 10,
    fontWeight: '600',
  },
  qrSection: {
    alignItems: 'center',
    width: '100%',
  },
  qrInstruction: {
    color: '#aaa',
    marginBottom: 20,
    fontSize: 14,
  },
  qrWrapper: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 20,
    elevation: 10,
  },
  qrImage: {
    width: 220,
    height: 220,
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

  // ---- Barra superior ----
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#111',
    paddingTop: 50,        // espacio para la notch/status bar
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  hamburger: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    gap: 5,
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

  // ---- Overlay (fondo oscuro del drawer) ----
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
  drawerName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  drawerControl: {
    color: '#666',
    fontSize: 12,
    marginTop: 4,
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

  // ---- Boleta ----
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
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  tableRowAlt: {
    backgroundColor: '#1a1a1a',
  },
  tableCell: {
    color: '#ccc',
    fontSize: 14,
  },
  calText: {
    color: '#4caf7d',
    fontWeight: '700',
  },

  // ---- Horario ----
  scheduleItem: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#9e2323',
  },
  scheduleDay: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
    marginBottom: 6,
  },
  scheduleClass: {
    color: '#999',
    fontSize: 13,
    lineHeight: 22,
  },

  // ---- Registros ----
  recordItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111',
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
  },
  recordDate: {
    color: '#aaa',
    fontSize: 13,
    flex: 1,
  },
  recordStatus: {
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 3,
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
  recordTime: {
    color: '#666',
    fontSize: 12,
    flex: 1,
    textAlign: 'right',
  },
});
