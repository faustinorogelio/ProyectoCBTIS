import { useRouter } from 'expo-router';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';

export default function RoleSelector() {
  const router = useRouter();

  return (
    <View style={styles.container}>

      {/* IZQUIERDA — texto */}
      <View style={styles.left}>
        <Text style={styles.tag}>Acceso institucional</Text>
        <Text style={styles.headline}>CBTis{'\n'}149.</Text>
        <Text style={styles.subtitle1}>Bienvenido</Text>
        <Text style={styles.subtitle2}>Escoge tu rol para continuar</Text>
      </View>

      {/* CENTRO — logo (falta agregarlo)*/}
      <View style={styles.center}>
        <Image
          source={require('../../assets/images/logo-cbtis..png')}
          style={styles.logo}
        />
      </View>

      {/* DERECHA — botones */}
      <View style={styles.right}>

        {/* Botón alumno — redirige igual que antes */}
        <TouchableOpacity
          style={styles.btnPrimary}
          onPress={() => router.push({ pathname: './login', params: { rol: 'alumno' } })}
        >
          <Text style={styles.btnPrimaryText}>SOY ALUMNO O PAPÁ</Text>
        </TouchableOpacity>

        {/* Botón maestro — redirige igual que antes */}
        <TouchableOpacity
          style={styles.btnSecondary}
          onPress={() => router.push({ pathname: './login', params: { rol: 'maestro' } })}
        >
          <Text style={styles.btnSecondaryText}>SOY MAESTRO O DIRECTIVO</Text>
        </TouchableOpacity>

        {/* Pie de pantalla */}
        <View style={styles.footer}>
          <View style={styles.dot} />
          <Text style={styles.footerText}>CBTis 149</Text>
        </View>

      </View>

    </View>
  );
}

const styles = StyleSheet.create({

  // Contenedor principal en fila horizontal
  container: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0d0d0d',
    paddingHorizontal: 48,
  },

  // Columna izquierda — texto
  left: {
    flex: 1,
    paddingRight: 20,
  },

  // Columna central — logo con líneas divisoras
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

  // Columna derecha — botones
  right: {
    flex: 1,
    paddingLeft: 20,
    gap: 14,
  },

  // Logo
  logo: {
    width: 140,
    height: 140,
    resizeMode: 'contain',
  },

  // Etiqueta roja pequeña
  tag: {
    fontSize: 10,
    letterSpacing: 4,
    color: '#9e2323',
    textTransform: 'uppercase',
    marginBottom: 14,
  },

  // Título grande
  headline: {
    fontSize: 55,
    fontWeight: '900',
    color: '#ffffff',
    fontStyle: 'italic',
    lineHeight: 54,
    marginBottom: 14,
  },

  // Subtítulo 1 — Bienvenido
  subtitle1: {
    fontSize: 25,
    color: '#cccccc',
    fontWeight: '400',
    letterSpacing: 1,
    marginBottom: 8,
  },

  // Subtítulo 2 — Escoge tu rol
  subtitle2: {
    fontSize: 20,
    color: '#666666',
    letterSpacing: 0.5,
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
    backgroundColor: 'transparet',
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