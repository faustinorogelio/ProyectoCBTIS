import { useRouter } from 'expo-router';
import { View, Text, TouchableOpacity, StyleSheet, Image, useWindowDimensions } from 'react-native';

export default function RoleSelector() {
  const router = useRouter();

  // Detecta si es móvil o web según el ancho de pantalla
  // Menor a 768px → móvil, Mayor → laptop/web
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  return (
    <View style={[styles.container, isMobile && styles.containerMobile]}>

      {isMobile ? (
        // ── LAYOUT MÓVIL — columna vertical ──
        <>
          <Image
            source={require('../../assets/images/logo-cbtis..png')}
            style={styles.logoMobile}
          />
          <Text style={styles.tag}>Acceso institucional</Text>
          <Text style={styles.headlineMobile}>CBTis 149.</Text>
          <Text style={styles.subtitle1Mobile}>Bienvenido</Text>
          <Text style={styles.subtitle2Mobile}>Escoge tu rol para continuar</Text>
          <View style={styles.dividerMobile} />
          <TouchableOpacity
            style={styles.btnPrimary}
            onPress={() => router.push({ pathname: './login', params: { rol: 'alumno' } })}
          >
            <Text style={styles.btnPrimaryText}>SOY ALUMNO O PAPÁ</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.btnSecondary}
            onPress={() => router.push({ pathname: './login', params: { rol: 'maestro' } })}
          >
            <Text style={styles.btnSecondaryText}>SOY MAESTRO O DIRECTIVO</Text>
          </TouchableOpacity>
          <View style={styles.footer}>
            <View style={styles.dot} />
            <Text style={styles.footerText}>CBTis 149</Text>
          </View>
        </>
      ) : (
        // ── LAYOUT WEB/LAPTOP — 3 columnas ──
        <>
          {/* IZQUIERDA — texto */}
          <View style={styles.left}>
            <Text style={styles.tag}>Acceso institucional</Text>
            <Text style={styles.headline}>CBTis{'\n'}149.</Text>
            <Text style={styles.subtitle1}>Bienvenido</Text>
            <Text style={styles.subtitle2}>Escoge tu rol para continuar</Text>
          </View>

          {/* CENTRO — logo */}
          <View style={styles.center}>
            <Image
              source={require('../../assets/images/logo-cbtis..png')}
              style={styles.logo}
            />
          </View>

          {/* DERECHA — botones */}
          <View style={styles.right}>
            <TouchableOpacity
              style={styles.btnPrimary}
              onPress={() => router.push({ pathname: './login', params: { rol: 'alumno' } })}
            >
              <Text style={styles.btnPrimaryText}>SOY ALUMNO O PAPÁ</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.btnSecondary}
              onPress={() => router.push({ pathname: './login', params: { rol: 'maestro' } })}
            >
              <Text style={styles.btnSecondaryText}>SOY MAESTRO O DIRECTIVO</Text>
            </TouchableOpacity>
            <View style={styles.footer}>
              <View style={styles.dot} />
              <Text style={styles.footerText}>CBTis 149</Text>
            </View>
          </View>
        </>
      )}

    </View>
  );
}

const styles = StyleSheet.create({

  // Contenedor web — fila horizontal (3 columnas)
  container: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0d0d0d',
    paddingHorizontal: 48,
  },

  // Contenedor móvil — columna vertical
  containerMobile: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingHorizontal: 28,
    paddingBottom: 48,
  },

  // Columna izquierda — texto (solo web)
  left: {
    flex: 1,
    paddingRight: 20,
  },

  // Columna central — logo (solo web)
  center: {
    width: 180,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#1a1a1a',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },

  // Columna derecha — botones (solo web)
  right: {
    flex: 1,
    paddingLeft: 20,
    gap: 14,
  },

  // Logo web
  logo: {
    width: 140,
    height: 140,
    resizeMode: 'contain',
  },

  // Logo móvil — más pequeño
  logoMobile: {
    width: 70,
    height: 70,
    resizeMode: 'contain',
    marginBottom: 16,
  },

  // Etiqueta roja pequeña
  tag: {
    fontSize: 10,
    letterSpacing: 4,
    color: '#9e2323',
    textTransform: 'uppercase',
    marginBottom: 14,
  },

  // Título grande web
  headline: {
    fontSize: 55,
    fontWeight: '900',
    color: '#ffffff',
    fontStyle: 'italic',
    lineHeight: 54,
    marginBottom: 14,
  },

  // Título grande móvil
  headlineMobile: {
    fontSize: 48,
    fontWeight: '900',
    color: '#ffffff',
    fontStyle: 'italic',
    lineHeight: 50,
    marginBottom: 10,
  },

  // Subtítulo 1 web
  subtitle1: {
    fontSize: 25,
    color: '#cccccc',
    fontWeight: '400',
    letterSpacing: 1,
    marginBottom: 8,
  },

  // Subtítulo 1 móvil
  subtitle1Mobile: {
    fontSize: 22,
    color: '#cccccc',
    fontWeight: '400',
    letterSpacing: 1,
    marginBottom: 6,
  },

  // Subtítulo 2 web
  subtitle2: {
    fontSize: 20,
    color: '#666666',
    letterSpacing: 0.5,
  },

  // Subtítulo 2 móvil
  subtitle2Mobile: {
    fontSize: 15,
    color: '#666666',
    letterSpacing: 0.5,
    marginBottom: 0,
  },

  // Línea divisora solo en móvil
  dividerMobile: {
    width: '100%',
    height: 1,
    backgroundColor: '#1e1e1e',
    marginVertical: 28,
  },

  // Botón principal — guinda sólido
  btnPrimary: {
    width: '100%',
    paddingVertical: 18,
    backgroundColor: '#9e2323',
    borderRadius: 10,
    alignItems: 'center',
  },

  // Texto botón principal
  btnPrimaryText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },

  // Botón secundario — transparente con borde
  btnSecondary: {
    width: '100%',
    paddingVertical: 17,
    backgroundColor: 'transparent',  // ← corregí el typo "transparet" que tenías
    borderWidth: 1,
    borderColor: '#9e2323',
    borderRadius: 10,
    alignItems: 'center',
  },

  // Texto botón secundario
  btnSecondaryText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },

  // Footer
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },

  // Punto guinda
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#9e2323',
  },

  // Texto footer
  footerText: {
    fontSize: 10,
    color: '#333333',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },

});