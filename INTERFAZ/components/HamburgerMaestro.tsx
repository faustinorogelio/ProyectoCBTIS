// ============================================================
// COMPONENTE REUTILIZABLE: HamburgerMaestro
// components/HamburgerMaestro.tsx
// ============================================================
// Úsalo en cualquier pantalla del maestro como wrapper.
// Pásale los datos del maestro y el contenido como children.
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
interface HamburgerMaestroProps {
  n: string;           // nombre del maestro
  ap: string;          // apellido del maestro
  numEmpleado: string;
  materia?: string;
  /** Todos los params de la ruta (para pasarlos en la navegación) */
  params: Record<string, any>;
  children: React.ReactNode;
}

export default function HamburgerMaestro({
  n,
  ap,
  numEmpleado,
  materia,
  params,
  children,
}: HamburgerMaestroProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const router   = useRouter();
  const pathname = usePathname();

  // ---- Detecta qué sección está activa según la ruta actual ----
  const getActiveTab = (): string => {
    if (pathname.includes('Clases'))          return 'clases';
    if (pathname.includes('Asistencias'))     return 'asistencias';
    if (pathname.includes('Calificaciones'))  return 'calificaciones';
    return 'dashboard';
  };
  const activeTab = getActiveTab();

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

  // ---- Parámetros comunes que se pasan a todas las pantallas ----
  const sharedParams = {
    numEmpleado,
    nombre:   n,
    apellido: ap,
    materia:  materia ?? '',
    ...params,
  };

  // ---- Navegación entre secciones ----
  const navigateTo = (tab: string) => {
    closeMenu();

    const rutas: Record<string, string> = {
      clases:          '/opcionesMaestro/Clases',
      asistencias:     '/opcionesMaestro/Asistencias',
      calificaciones:  '/opcionesMaestro/Calificaciones',
    };

    if (rutas[tab]) {
      router.push({ pathname: rutas[tab] as any, params: sharedParams });
    } else {
      // Volver al Inicio (dashboard maestro)
      router.push({ pathname: '/maestro_dashboard' as any, params: sharedParams });
    }
  };

  // ---- Inicial del nombre para el drawer ----
  const inicial = n ? n.charAt(0).toUpperCase() : '?';

  // ---- Opciones del menú ----
  const menuItems = [
    { label: '🏠   Inicio',          key: 'dashboard'      },
    { label: '📚   Clases',           key: 'clases'         },
    { label: '📅   Asistencias',      key: 'asistencias'    },
    { label: '📊   Calificaciones',   key: 'calificaciones' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: '#0a0a0a' }}>

      {/* ---- BARRA SUPERIOR ---- */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={openMenu} style={styles.hamburger}>
          <View style={styles.bar} />
          <View style={styles.bar} />
          <View style={styles.bar} />
        </TouchableOpacity>

        <Text style={styles.topBarLabel}>CBTis 149</Text>

        {/* Spacer para centrar el label */}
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
        {/* Encabezado con info del maestro */}
        <View style={styles.drawerHeader}>
          <Text style={styles.drawerRole}>👨‍🏫 Maestro</Text>
          <Text style={styles.drawerName}>{n} {ap}</Text>
          <View style={styles.drawerBadge}>
            <Text style={styles.drawerBadgeText}>Emp. {numEmpleado}</Text>
          </View>
          {materia ? <Text style={styles.drawerMateria}>{materia}</Text> : null}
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
    backgroundColor: '#0a0a0a',
    paddingTop: 50,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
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
  bar: {
    width: 22,
    height: 2,
    backgroundColor: '#9e2323',
    borderRadius: 2,
    marginBottom: 5,
  },
  overlay: {
    position: 'absolute',
    top: 0, left: 0,
    width: SCREEN_WIDTH,
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.65)',
    zIndex: 10,
  },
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
  drawerHeader: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
    marginBottom: 10,
  },
  drawerRole: {
    color: '#9e2323',
    fontSize: 10,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  drawerName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
    fontStyle: 'italic',
    marginBottom: 10,
  },
  drawerBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#1a0a0a',
    borderWidth: 1,
    borderColor: '#9e2323',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 6,
  },
  drawerBadgeText: {
    color: '#9e2323',
    fontSize: 11,
    fontWeight: '700',
  },
  drawerMateria: {
    color: '#555',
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
    backgroundColor: '#1a0a0a',
  },
  drawerItemText: {
    color: '#555',
    fontSize: 14,
  },
  drawerItemTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
});
