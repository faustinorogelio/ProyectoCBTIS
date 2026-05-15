// ============================================================
// COMPONENTE REUTILIZABLE: HamburgerAlumno (CON SOPORTE DARK MODE)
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
  useColorScheme, // Importado para detectar el tema
} from 'react-native';
import { useRouter, usePathname } from 'expo-router';

const DRAWER_WIDTH = 260;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Paletas de colores (Iguales a las de tu Dashboard para consistencia)
const light = {
  bg: '#FDFCFB',
  card: '#FFFFFF',
  cardBorder: '#E8E4E0',
  accent: '#69152B',
  text: '#2D2D2D',
  textMuted: '#6B6B6B',
  divider: '#E8E4E0',
  pillCtrlBg: '#F0EDEB',
};

const dark = {
  bg: '#121212',
  card: '#1E1014',
  cardBorder: '#2A1A1E',
  accent: '#8C1C39',
  text: '#E0E0E0',
  textMuted: '#C292A1',
  divider: '#2A1A1E',
  pillCtrlBg: '#1E1014',
};

interface HamburgerAlumnoProps {
  nombre: string;
  nombreCompleto: string;
  numControl: string;
  grupo: string;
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
  
  // DETECCIÓN DE TEMA
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;

  const getActiveTab = (): string => {
    if (pathname.includes('Boleta')) return 'boleta';
    if (pathname.includes('Horario')) return 'horario';
    if (pathname.includes('registrosAsistencia')) return 'registros';
    if (pathname.includes('logAsistencia')) return 'entrada';
    if (pathname.includes('Ajustes')) return 'ajustes';
    return 'dashboard';
  };
  const activeTab = getActiveTab();

  const getTitle = (): string => {
    switch (activeTab) {
      case 'boleta': return 'Boleta';
      case 'horario': return 'Horario';
      case 'registros': return 'Registros';
      case 'entrada': return 'Entrada';
      case 'ajustes': return 'Ajustes';
      default: return `¡Hola, ${nombre}!`;
    }
  };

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

  const sharedParams = {
    ...params,
    nombre,
    numControl,
    grupo,
  };

  const navigateTo = (tab: string) => {
    closeMenu();
    const rutas: Record<string, string> = {
      boleta: '/opcionesAlumno/Boleta',
      horario: '/opcionesAlumno/Horario',
      registros: '/opcionesAlumno/registrosAsistencia',
      entrada: '/opcionesAlumno/logAsistencia',
      ajustes: '/opcionesAlumno/Ajustes',
    };

    if (rutas[tab]) {
      router.push({ pathname: rutas[tab] as any, params: sharedParams });
    } else {
      router.push({ pathname: '/alumno_dashboard' as any, params: sharedParams });
    }
  };

  const menuItems = [
    { label: '🏠   Inicio', key: 'dashboard' },
    { label: '📋   Boleta', key: 'boleta' },
    { label: '🕐   Horario', key: 'horario' },
    { label: '📅   Registros', key: 'registros' },
    { label: '✅   Entrada', key: 'entrada' },
    { label: '⚙️   Ajustes', key: 'ajustes' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>

      {/* BARRA SUPERIOR DINÁMICA */}
      <View style={[styles.topBar, { backgroundColor: C.card, borderBottomColor: C.divider }]}>
        <TouchableOpacity onPress={openMenu} style={styles.hamburger}>
          <View style={[styles.bar, { backgroundColor: C.accent }]} />
          <View style={[styles.bar, { backgroundColor: C.accent }]} />
          <View style={[styles.bar, { backgroundColor: C.accent }]} />
        </TouchableOpacity>

        <Text style={[styles.topBarTitle, { color: C.text }]} numberOfLines={1}>
          {getTitle()}
        </Text>

        <View style={{ width: 44 }} />
      </View>

      {children}

      {menuOpen && (
        <TouchableWithoutFeedback onPress={closeMenu}>
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>
      )}

      {/* DRAWER (MENÚ LATERAL) DINÁMICO */}
      <Animated.View
        style={[styles.drawer, { backgroundColor: C.card, borderRightColor: C.divider, transform: [{ translateX: drawerAnim }] }]}
      >
        <View style={[styles.drawerHeader, { borderBottomColor: C.divider }]}>
          <Text style={[styles.drawerName, { color: C.text }]}>{nombreCompleto}</Text>
          <Text style={[styles.drawerControl, { color: C.textMuted }]}>
            {numControl} · {grupo}
          </Text>
        </View>

        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[
              styles.drawerItem,
              activeTab === item.key && { backgroundColor: C.pillCtrlBg, borderLeftColor: C.accent },
            ]}
            onPress={() => navigateTo(item.key)}
          >
            <Text
              style={[
                styles.drawerItemText,
                { color: C.textMuted },
                activeTab === item.key && { color: C.text, fontWeight: '700' },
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

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  hamburger: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    gap: 5,
  },
  bar: {
    width: 24,
    height: 3,
    borderRadius: 2,
  },
  topBarTitle: {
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
    zIndex: 20,
    paddingTop: 60,
    borderRightWidth: 1,
  },
  drawerHeader: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomWidth: 1,
    marginBottom: 10,
  },
  drawerName: {
    fontSize: 16,
    fontWeight: '700',
  },
  drawerControl: {
    fontSize: 12,
    marginTop: 4,
  },
  drawerItem: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderLeftWidth: 4,
    borderLeftColor: 'transparent',
  },
  drawerItemText: {
    fontSize: 15,
  },
});