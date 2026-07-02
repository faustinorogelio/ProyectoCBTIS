// ============================================================
// COMPONENTE REUTILIZABLE: HamburgerMaestro (DARK/LIGHT MODE)
// components/HamburgerMaestro.tsx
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
  useColorScheme, // Importar para detectar el tema
} from 'react-native';
import { useRouter, usePathname } from 'expo-router';

const DRAWER_WIDTH = 260;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ─── PALETAS DE COLORES ────────────────────────────────────────
const light = {
  bg:              '#FDFCFB',
  card:            '#FFFFFF',
  cardBorder:      '#E8E4E0',
  accent:          '#69152B', // Guinda institucional
  text:            '#2D2D2D',
  textMuted:       '#6B6B6B',
  divider:         '#E8E4E0',
  pillBg:          '#F5E8EB',
  overlay:         'rgba(0,0,0,0.4)',
};

const dark = {
  bg:              '#0a0a0a',
  card:            '#121212',
  cardBorder:      '#1a1a1a',
  accent:          '#9e2323', // Rojo vibrante
  text:            '#FFFFFF',
  textMuted:       '#555555',
  divider:         '#1a1a1a',
  pillBg:          '#1a0a0a',
  overlay:         'rgba(0,0,0,0.7)',
};

interface HamburgerMaestroProps {
  n: string;
  apPaterno: string;
  apMaterno: string;
  numEmpleado: string;
  materia?: string;
  params: Record<string, any>;
  children: React.ReactNode;
}

export default function HamburgerMaestro({
  n,
  apPaterno,
  apMaterno,
  numEmpleado,
  materia,
  params,
  children,
}: HamburgerMaestroProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const router = useRouter();
  const pathname = usePathname();

  // Detección de esquema de color
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;

  const esAdmin = String(params?.esAdmin) === '1';

  const getActiveTab = (): string => {
    if (pathname.includes('Clases'))          return 'clases';
    if (pathname.includes('Asistencias'))     return 'asistencias';
    if (pathname.includes('Calificaciones'))  return 'calificaciones';
    if (pathname.includes('admin'))           return 'admin';
    if (pathname.includes('Ajustes'))         return 'ajustes';
    if (pathname.includes("Grupos"))          return 'grupos'
    return 'dashboard';
  };
  const activeTab = getActiveTab();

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
    numEmpleado,
    nombre: n,
    apPaterno: apPaterno ,
    apMaterno: apMaterno,
    materia: materia ?? '',
    ...params,
  };

  const navigateTo = (tab: string) => {
    closeMenu();
    const rutas: Record<string, string> = {
      clases:         '/opcionesMaestro/Clases',
      asistencias:    '/opcionesMaestro/Asistencias',
      calificaciones: '/opcionesMaestro/Calificaciones',
      admin:          '/opcionesMaestro/AdminProtocoloACME',
      ajustes:        '/opcionesMaestro/Ajustes',
      grupos:         '/opcionesMaestro/verGrupo'
    };

    if (rutas[tab]) {
      router.push({ pathname: rutas[tab] as any, params: sharedParams });
    } else {
      router.push({ pathname: '/maestro_dashboard' as any, params: sharedParams });
    }
  };

  const menuItems = [
    { label: '🏠   Inicio',          key: 'dashboard'      },
    { label: '👨‍🏫👩‍🏫 Grupos',         key: 'grupos'        },
    { label: '📚   Clases',          key: 'clases'         },
    { label: '📅   Asistencias',     key: 'asistencias'    },
    { label: '📊   Calificaciones',  key: 'calificaciones' },
    { label: '⚙️   Ajustes',         key: 'ajustes'        },
  ];

  if (esAdmin) {
    menuItems.push({ label: '🛡️   Panel Admin', key: 'admin' });
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* BARRA SUPERIOR DINÁMICA */}
      <View style={[styles.topBar, { backgroundColor: C.card, borderBottomColor: C.divider }]}>
        <TouchableOpacity onPress={openMenu} style={styles.hamburger}>
          <View style={[styles.bar, { backgroundColor: C.accent }]} />
          <View style={[styles.bar, { backgroundColor: C.accent }]} />
          <View style={[styles.bar, { backgroundColor: C.accent }]} />
        </TouchableOpacity>
        <Text style={[styles.topBarLabel, { color: C.accent }]}>CBTis 149</Text>
        <View style={{ width: 44 }} />
      </View>

      {children}

      {menuOpen && (
        <TouchableWithoutFeedback onPress={closeMenu}>
          <View style={[styles.overlay, { backgroundColor: C.overlay }]} />
        </TouchableWithoutFeedback>
      )}

      {/* DRAWER LATERAL DINÁMICO */}
      <Animated.View style={[
        styles.drawer, 
        { 
            backgroundColor: C.card, 
            borderRightColor: C.divider, 
            transform: [{ translateX: drawerAnim }] 
        }
      ]}>
        <View style={[styles.drawerHeader, { borderBottomColor: C.divider }]}>
          <Text style={[
            styles.drawerRole, 
            esAdmin ? { color: '#3498db' } : { color: C.accent }
          ]}>
            {esAdmin ? '🛡️ Administrador' : '👨‍🏫 Maestro'}
          </Text>
          <Text style={[styles.drawerName, { color: C.text }]}>{n} {apPaterno} {apMaterno}</Text>
          
          <View style={[
            styles.drawerBadge, 
            { backgroundColor: C.pillBg, borderColor: esAdmin ? '#3498db' : C.accent }
          ]}>
            <Text style={[
                styles.drawerBadgeText, 
                { color: esAdmin ? '#3498db' : C.accent }
            ]}>
              Emp. {numEmpleado}
            </Text>
          </View>
          
          {materia && !esAdmin ? (
            <Text style={[styles.drawerMateria, { color: C.textMuted }]}>{materia}</Text>
          ) : null}
        </View>

        {menuItems.map((item) => {
          const isItemAdmin = item.key === 'admin';
          const isActive = activeTab === item.key;
          
          return (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.drawerItem,
                isActive && { borderLeftColor: isItemAdmin ? '#3498db' : C.accent, backgroundColor: C.pillBg },
                isActive && isItemAdmin && { backgroundColor: '#0a1a2a' }
              ]}
              onPress={() => navigateTo(item.key)}
            >
              <Text
                style={[
                  styles.drawerItemText,
                  { color: C.textMuted },
                  isActive && { color: C.text, fontWeight: '700' },
                  isActive && isItemAdmin && { color: '#3498db' }
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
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
  topBarLabel: {
    fontSize: 10,
    letterSpacing: 4,
    textTransform: 'uppercase',
    flex: 1,
    textAlign: 'center',
    fontWeight: '700',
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
    borderRadius: 2,
    marginBottom: 5,
  },
  overlay: {
    position: 'absolute',
    top: 0, left: 0,
    width: SCREEN_WIDTH,
    height: '100%',
    zIndex: 10,
  },
  drawer: {
    position: 'absolute',
    top: 0, left: 0,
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
  drawerRole: {
    fontSize: 10,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 6,
    fontWeight: '700',
  },
  drawerName: {
    fontSize: 16,
    fontWeight: '900',
    fontStyle: 'italic',
    marginBottom: 10,
  },
  drawerBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 6,
  },
  drawerBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  drawerMateria: {
    fontSize: 12,
    marginTop: 2,
  },
  drawerItem: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderLeftWidth: 4,
    borderLeftColor: 'transparent',
  },
  drawerItemText: {
    fontSize: 14,
  },
});