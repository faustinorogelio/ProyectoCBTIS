// ============================================================
// COMPONENTE REUTILIZABLE: HamburgerAlumno
// ============================================================
// Úsalo en cualquier pantalla del alumno como wrapper.
// Pásale los params del alumno y el contenido de la pantalla
// como children. El menú y la navegación están aquí.
// ============================================================

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  TouchableWithoutFeedback,
  Dimensions,
} from 'react-native';
import { useRouter, usePathname } from 'expo-router';

const DRAWER_WIDTH = 260;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ---- Tipos de las props ----
interface HamburgerAlumnoProps {
  nombre: string;
  nombreCompleto: string;
  numControl: string;
  grupo: string;
  /** Todos los params de la ruta (para pasarlos en la navegación) */
  params: Record<string, any>;
  children: React.ReactNode;
}

export default function HamburgerAlumno({
  nombre,
  nombreCompleto,
  numControl,
  grupo,
  params,
  children,
}: HamburgerAlumnoProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const router = useRouter();
  const pathname = usePathname();

  // ---- Detecta qué sección está activa según la ruta actual ----
  const getActiveTab = (): string => {
    if (pathname.includes('Boleta')) return 'boleta';
    if (pathname.includes('Horario')) return 'horario';
    if (pathname.includes('registrosAsistencia')) return 'registros';
    if (pathname.includes('logAsistencia')) return 'entrada';
    return 'dashboard';
  };
  const activeTab = getActiveTab();

  // ---- Título dinámico en la top bar ----
  const getTitle = (): string => {
    switch (activeTab) {
      case 'boleta':    return 'Boleta';
      case 'horario':   return 'Horario';
      case 'registros': return 'Registros';
      case 'entrada':   return 'Entrada';
      default:          return `¡Hola, ${nombre}!`;
    }
  };

  // ---- Animación del drawer ----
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

  // ---- Navegación entre secciones ----
  // Parámetros comunes que se pasan a todas las pantallas
    const sharedParams = {
      id:               params.id,
      nombre,
      apellido_paterno: params.apellido_paterno,
      apellido_materno: params.apellido_materno,
      numControl,
      grado:            params.grado,
      grupo,
      turno:            params.turno,
      activo:           params.activo,
      especialidad:     params.especialidad ?? '',
      aula:             params.aula ?? '',
    };

  const navigateTo = (tab: string) => {
    closeMenu();

    const rutas: Record<string, string> = {
      boleta:    '/opcionesAlumno/Boleta',
      horario:   '/opcionesAlumno/Horario',
      registros: '/opcionesAlumno/registrosAsistencia',
      entrada:   '/opcionesAlumno/logAsistencia',
    };

    if (rutas[tab]) {
      router.push({ pathname: rutas[tab] as any, params: sharedParams });
    } else {
      // Volver a Inicio (dashboard)
      router.push({ pathname: '/alumno_dashboard' as any, params: sharedParams });
    }
  };

  // ---- Opciones del menú ----
  const menuItems = [
    { label: '🏠   Inicio',     key: 'dashboard' },
    { label: '📋   Boleta',     key: 'boleta'    },
    { label: '🕐   Horario',    key: 'horario'   },
    { label: '📅   Registros',  key: 'registros' },
    { label: '✅   Entrada',    key: 'entrada'   },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>

      {/* ---- BARRA SUPERIOR ---- */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={openMenu} style={styles.hamburger}>
          <View style={styles.bar} />
          <View style={styles.bar} />
          <View style={styles.bar} />
        </TouchableOpacity>

        <Text style={styles.topBarTitle} numberOfLines={1}>
          {getTitle()}
        </Text>

        {/* Spacer para centrar el título */}
        <View style={{ width: 44 }} />
      </View>

      {/* ---- CONTENIDO DE LA PANTALLA (children) ---- */}
      {children}

      {/* ---- OVERLAY (fondo oscuro al abrir el menú) ---- */}
      {menuOpen && (
        <TouchableWithoutFeedback onPress={closeMenu}>
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>
      )}

      {/* ---- DRAWER LATERAL ANIMADO ---- */}
      <Animated.View
        style={[styles.drawer, { transform: [{ translateX: drawerAnim }] }]}
      >
        {/* Encabezado con info del alumno */}
        <View style={styles.drawerHeader}>
          <Text style={styles.drawerName}>{nombreCompleto}</Text>
          <Text style={styles.drawerControl}>
            {numControl} · {grupo}
          </Text>
        </View>

        {/* Ítems del menú */}
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[
              styles.drawerItem,
              activeTab === item.key && styles.drawerItemActive,
            ]}
            onPress={() => navigateTo(item.key)}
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

// ---- ESTILOS ----
const styles = StyleSheet.create({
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
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: SCREEN_WIDTH,
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.55)',
    zIndex: 10,
  },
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
});
