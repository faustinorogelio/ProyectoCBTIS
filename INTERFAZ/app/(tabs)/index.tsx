import { useRouter } from 'expo-router';
import { View, Text, TouchableOpacity, StyleSheet, Image, useWindowDimensions, useColorScheme } from 'react-native';

const light = {
  bg:           '#FDFCFB',
  accent:       '#69152B',
  headline:     '#2D2D2D',
  sub1:         '#2D2D2D',
  sub2:         '#6B6B6B',
  divider:      '#E8E4E0',
  centerBorder: '#E8E4E0',
  btnSecText:   '#69152B',
  footerText:   '#B0A8A0',
  dot:          '#69152B',
};

const dark = {
  bg:           '#121212',
  accent:       '#8C1C39',
  headline:     '#E0E0E0',
  sub1:         '#E0E0E0',
  sub2:         '#C292A1',
  divider:      '#2A1A1E',
  centerBorder: '#2A1A1E',
  btnSecText:   '#E0E0E0',
  footerText:   '#4A3A3E',
  dot:          '#8C1C39',
};

export default function RoleSelector() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;

  return (
    <View style={[styles.container, { backgroundColor: C.bg }, isMobile && styles.containerMobile]}>

      {isMobile ? (
        <>
          <Image
            source={require('../../assets/images/logo-cbtis..png')}
            style={styles.logoMobile}
          />
          <Text style={[styles.tag, { color: C.accent }]}>Acceso institucional</Text>
          <Text style={[styles.headlineMobile, { color: C.headline }]}>CBTis 149.</Text>
          <Text style={[styles.subtitle1Mobile, { color: C.sub1 }]}>Bienvenido</Text>
          <Text style={[styles.subtitle2Mobile, { color: C.sub2 }]}>Escoge tu rol para continuar</Text>
          <View style={[styles.dividerMobile, { backgroundColor: C.divider }]} />
          <TouchableOpacity
            style={[styles.btnPrimary, { backgroundColor: C.accent }]}
            onPress={() => router.push({ pathname: './login', params: { rol: 'alumno' } })}
          >
            <Text style={styles.btnPrimaryText}>SOY ALUMNO O PAPÁ</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btnSecondary, { borderColor: C.accent }]}
            onPress={() => router.push({ pathname: './login', params: { rol: 'maestro' } })}
          >
            <Text style={[styles.btnSecondaryText, { color: C.btnSecText }]}>SOY MAESTRO O DIRECTIVO</Text>
          </TouchableOpacity>
          <View style={styles.footer}>
            <View style={[styles.dot, { backgroundColor: C.dot }]} />
            <Text style={[styles.footerText, { color: C.footerText }]}>CBTis 149</Text>
          </View>
        </>
      ) : (
        <>
          <View style={styles.left}>
            <Text style={[styles.tag, { color: C.accent }]}>Acceso institucional</Text>
            <Text style={[styles.headline, { color: C.headline }]}>CBTis{'\n'}149.</Text>
            <Text style={[styles.subtitle1, { color: C.sub1 }]}>Bienvenido</Text>
            <Text style={[styles.subtitle2, { color: C.sub2 }]}>Escoge tu rol para continuar</Text>
          </View>

          <View style={[styles.center, { borderColor: C.centerBorder }]}>
            <Image
              source={require('../../assets/images/logo-cbtis..png')}
              style={styles.logo}
            />
          </View>

          <View style={styles.right}>
            <TouchableOpacity
              style={[styles.btnPrimary, { backgroundColor: C.accent }]}
              onPress={() => router.push({ pathname: './login', params: { rol: 'alumno' } })}
            >
              <Text style={styles.btnPrimaryText}>SOY ALUMNO O PAPÁ</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btnSecondary, { borderColor: C.accent }]}
              onPress={() => router.push({ pathname: './login', params: { rol: 'maestro' } })}
            >
              <Text style={[styles.btnSecondaryText, { color: C.btnSecText }]}>SOY MAESTRO O DIRECTIVO</Text>
            </TouchableOpacity>
            <View style={styles.footer}>
              <View style={[styles.dot, { backgroundColor: C.dot }]} />
              <Text style={[styles.footerText, { color: C.footerText }]}>CBTis 149</Text>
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
    textTransform: 'uppercase',
    marginBottom: 14,
  },
  headline: {
    fontSize: 55,
    fontWeight: '900',
    fontStyle: 'italic',
    lineHeight: 54,
    marginBottom: 14,
  },
  headlineMobile: {
    fontSize: 48,
    fontWeight: '900',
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
    marginVertical: 28,
  },
  btnPrimary: {
    width: '100%',
    paddingVertical: 18,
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
    borderRadius: 10,
    alignItems: 'center',
  },
  btnSecondaryText: {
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
  },
  footerText: {
    fontSize: 10,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
});