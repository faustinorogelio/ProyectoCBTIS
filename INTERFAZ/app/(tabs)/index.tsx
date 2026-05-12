import { useRouter } from 'expo-router';
import { View, Text, TouchableOpacity, StyleSheet, Image, useWindowDimensions } from 'react-native';

export default function RoleSelector() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  return (
    <View style={[styles.container, isMobile && styles.containerMobile]}>

      {isMobile ? (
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
        <>
          <View style={styles.left}>
            <Text style={styles.tag}>Acceso institucional</Text>
            <Text style={styles.headline}>CBTis{'\n'}149.</Text>
            <Text style={styles.subtitle1}>Bienvenido</Text>
            <Text style={styles.subtitle2}>Escoge tu rol para continuar</Text>
          </View>

          <View style={styles.center}>
            <Image
              source={require('../../assets/images/logo-cbtis..png')}
              style={styles.logo}
            />
          </View>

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
  container: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0d0d0d',
    paddingHorizontal: 48,
  },
  containerMobile: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingHorizontal: 28,
    paddingBottom: 48,
  },
  left: {
    flex: 1,
    paddingRight: 20,
  },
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
  right: {
    flex: 1,
    paddingLeft: 20,
    gap: 14,
  },
  logo: {
    width: 140,
    height: 140,
    resizeMode: 'contain',
  },
  logoMobile: {
    width: 70,
    height: 70,
    resizeMode: 'contain',
    marginBottom: 16,
  },
  tag: {
    fontSize: 10,
    letterSpacing: 4,
    color: '#9e2323',
    textTransform: 'uppercase',
    marginBottom: 14,
  },
  headline: {
    fontSize: 55,
    fontWeight: '900',
    color: '#ffffff',
    fontStyle: 'italic',
    lineHeight: 54,
    marginBottom: 14,
  },
  headlineMobile: {
    fontSize: 48,
    fontWeight: '900',
    color: '#ffffff',
    fontStyle: 'italic',
    lineHeight: 50,
    marginBottom: 10,
  },
  subtitle1: {
    fontSize: 25,
    color: '#cccccc',
    fontWeight: '400',
    letterSpacing: 1,
    marginBottom: 8,
  },
  subtitle1Mobile: {
    fontSize: 22,
    color: '#cccccc',
    fontWeight: '400',
    letterSpacing: 1,
    marginBottom: 6,
  },
  subtitle2: {
    fontSize: 20,
    color: '#666666',
    letterSpacing: 0.5,
  },
  subtitle2Mobile: {
    fontSize: 15,
    color: '#666666',
    letterSpacing: 0.5,
    marginBottom: 0,
  },
  dividerMobile: {
    width: '100%',
    height: 1,
    backgroundColor: '#1e1e1e',
    marginVertical: 28,
  },
  btnPrimary: {
    width: '100%',
    paddingVertical: 18,
    backgroundColor: '#9e2323',
    borderRadius: 10,
    alignItems: 'center',
  },
  btnPrimaryText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  btnSecondary: {
    width: '100%',
    paddingVertical: 17,
    backgroundColor: 'transparent', 
    borderWidth: 1,
    borderColor: '#9e2323',
    borderRadius: 10,
    alignItems: 'center',
  },
  btnSecondaryText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#9e2323',
  },
  footerText: {
    fontSize: 10,
    color: '#333333',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },

});