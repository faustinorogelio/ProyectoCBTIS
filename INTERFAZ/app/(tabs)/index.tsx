import { useRouter } from 'expo-router';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';

export default function RoleSelector() {
  const router = useRouter();

  return (
    <View style={styles.container}>

      {/* Logo oficial */}
      <Image
        source={require('./assets/logo-cbtis..png')}
        style={styles.logo}
      />

      {/* Etiqueta pequeña arriba */}
      <Text style={styles.tag}>Acceso institucional</Text>

      {/* Título grande */}
      <Text style={styles.headline}>CBTis 149.</Text>

      {/* Subtítulo 1 */}
      <Text style={styles.subtitle1}>Bienvenido</Text>

      {/* Subtítulo 2 */}
      <Text style={styles.subtitle2}>Escoge tu rol para continuar</Text>

      {/* Línea divisora */}
      <View style={styles.divider} />

      {/* Botón alumno — redirige igual que antes */}
      <TouchableOpacity
        style={styles.btnPrimary}
        onPress={() => router.push({ pathname: './login', params: { rol: 'alumno' } })}
      >
        <Text style={styles.btnPrimaryText}>SOY ALUMNO</Text>
      </TouchableOpacity>

      {/* Botón maestro — redirige igual que antes */}
      <TouchableOpacity
        style={styles.btnSecondary}
        onPress={() => router.push({ pathname: './login', params: { rol: 'maestro' } })}
      >
        <Text style={styles.btnSecondaryText}>SOY MAESTRO</Text>
      </TouchableOpacity>

      {/* Pie de pantalla */}
      <View style={styles.footer}>
        <View style={styles.dot} />
        <Text style={styles.footerText}>TECNM · CBTis 149</Text>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({

  // Fondo principal — negro, contenido centrado verticalmente
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
    backgroundColor: '#0d0d0d',
    paddingHorizontal: 28,
    paddingBottom: 48,
  },

  // Logo oficial del CBTis
  logo: {
    width: 90,
    height: 90,
    resizeMode: 'contain',
    marginBottom: 16,
  },

  // Etiqueta roja pequeña sobre el título
  tag: {
    fontSize: 10,
    letterSpacing: 4,
    color: '#9e2323',
    textTransform: 'uppercase',
    marginBottom: 10,
  },

  // Título grande CBTis 149
  headline: {
    fontSize: 48,
    fontWeight: '700',
    color: '#ffffff',
    fontStyle: 'italic',
    lineHeight: 52,
    marginBottom: 12,
  },

  // Subtítulo 1 — Bienvenido
  subtitle1: {
    fontSize: 24,
    color: '#cccccc',
    fontWeight: '400',
    letterSpacing: 1,
    marginBottom: 6,
  },

  // Subtítulo 2 — Escoge tu rol
  subtitle2: {
    fontSize: 18,
    color: '#777777',
    letterSpacing: 0.5,
    marginBottom: 40,
  },

  // Línea separadora entre texto y botones
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: '#1e1e1e',
    marginBottom: 28,
  },

  // Botón principal — fondo guinda sólido (alumno)
  btnPrimary: {
    width: '100%',
    paddingVertical: 18,
    backgroundColor: '#9e2323',
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },

  // Texto del botón principal
  btnPrimaryText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },

  // Botón secundario — transparente con borde gris (maestro)
  btnSecondary: {
    width: '100%',
    paddingVertical: 17,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 10,
    alignItems: 'center',
  },

  // Texto del botón secundario
  btnSecondaryText: {
    color: '#777777',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },

  // Contenedor del pie de pantalla
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 28,
  },

  // Punto guinda decorativo del footer
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#9e2323',
  },

  // Texto institucional del footer
  footerText: {
    fontSize: 10,
    color: '#333333',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },

});
//hola o