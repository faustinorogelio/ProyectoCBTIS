import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, useColorScheme, ActivityIndicator, Alert
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

const light = {
  bg: '#FDFCFB', card: '#FFFFFF', border: '#E8E4E0', accent: '#69152B',
  text: '#2D2D2D', textMuted: '#6B6B6B', alertRed: '#D32F2F'
};
const dark = {
  bg: '#121212', card: '#1E1014', border: '#2A1A1E', accent: '#8C1C39',
  text: '#E0E0E0', textMuted: '#C292A1', alertRed: '#EF5350'
};

export default function MaestroCodigo() {
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;
  const params = useLocalSearchParams();
  const router = useRouter();

  const claseId = params.clase_id ?? '1';
  const materia = params.materia ?? 'Materia';

  const [codigo, setCodigo] = useState('----');
  const [segundos, setSegundos] = useState(60);
  const [cargando, setCargando] = useState(false);

  const cargarCodigo = async () => {
    setCargando(true);
    try {
      const res = await fetch(`https://proyectocbtis-production.up.railway.app/api/maestro/codigo_clase/${claseId}`);
      const data = await res.json();
      
      if (res.ok && data.status === "success") {
        setCodigo(data.codigo_2fa);
        setSegundos(data.segundos_restantes);
      } else {
        Alert.alert("Error", data.mensaje || "No se pudo recuperar el código.");
      }
    } catch (e) {
      console.error(e);
      Alert.alert("Error de Red", "No se logró conectar con el servidor.");
    } finally {
      setCargando(false);
    }
  };

  const refrescarCodigoManual = async () => {
    setCargando(true);
    try {
      const res = await fetch('https://proyectocbtis-production.up.railway.app/api/maestro/actualizar_codigo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clase_id: parseInt(String(claseId)) })
      });
      const data = await res.json();

      if (res.ok && data.status === "success") {
        setCodigo(data.codigo_2fa);
        setSegundos(data.segundos_restantes);
      } else {
        Alert.alert("Error", data.mensaje || "Error al generar nuevo token.");
      }
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Problema al sincronizar token.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarCodigo();
  }, [claseId]);

  useEffect(() => {
    const contador = setInterval(() => {
      setSegundos((prev) => {
        if (prev <= 1) {
          cargarCodigo();
          return 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(contador);
  }, []);

  const porcentajeBarra = (segundos / 60) * 100;

  return (
    <View style={[styles.container, { backgroundColor: C.bg }]}>
      <TouchableOpacity 
  style={[styles.btnVolver, { transform: [{ rotate: '180deg' }] }]} 
  onPress={() => router.back()}
>
  <Text style={[styles.btnVolverTexto, { color: C.textMuted }]}>
    ➔ VOLVER AL PANEL
  </Text>
</TouchableOpacity>

      <View style={[styles.card, { backgroundColor: C.card, borderColor: C.border }]}>
        <Text style={[styles.materiaTag, { color: C.accent }]}>{String(materia).toUpperCase()}</Text>
        <Text style={[styles.title, { color: C.text }]}>Código de Asistencia Autoadministrado</Text>
        <Text style={[styles.subtitle, { color: C.textMuted }]}>
          Los alumnos deben introducir este token temporal en sus aplicaciones móviles, asegurese de actualizarlo una vez que todos tomen lista.
        </Text>

        <View style={[styles.tokenContainer, { backgroundColor: C.bg, borderColor: C.border }]}>
          {cargando ? (
            <ActivityIndicator size="large" color={C.accent} style={{ height: 70 }} />
          ) : (
            <Text style={[styles.tokenText, { color: C.text }]}>{codigo}</Text>
          )}
        </View>

        <View style={styles.timerSection}>
          <Text style={[styles.timerLabel, { color: segundos <= 10 ? C.alertRed : C.textMuted }]}>
            {segundos <= 10 ? `⚠️ EXPIRANDO EN: ${segundos}s` : `El token cambiará automáticamente en: ${segundos}s`}
          </Text>
          <View style={[styles.barraFondo, { backgroundColor: C.border }]}>
            <View 
              style={[
                styles.barraProgreso, 
                { 
                  width: `${porcentajeBarra}%`, 
                  backgroundColor: segundos <= 10 ? C.alertRed : C.accent 
                }
              ]} 
            />
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.btnRefrescar, { backgroundColor: C.accent }]}
          onPress={refrescarCodigoManual}
          disabled={cargando}
        >
          <Text style={styles.btnRefrescarTexto}>FORZAR NUEVO CÓDIGO</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  btnVolver: { position: 'absolute', top: 50, left: 20, padding: 10 },
  btnVolverTexto: { fontSize: 11, fontWeight: '800', letterSpacing: 1, transform: [{ rotate: '180deg' }] },
  card: { padding: 24, borderRadius: 20, borderWidth: 1, alignItems: 'center', gap: 18 },
  materiaTag: { fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  title: { fontSize: 19, fontWeight: '900', fontStyle: 'italic', textAlign: 'center', lineHeight: 22 },
  subtitle: { fontSize: 12, textAlign: 'center', lineHeight: 18, paddingHorizontal: 4 },
  tokenContainer: { width: '100%', paddingVertical: 18, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  tokenText: { fontSize: 52, fontWeight: '900', letterSpacing: 8, fontStyle: 'italic', textAlign: 'center' },
  timerSection: { width: '100%', alignItems: 'center', gap: 8, marginTop: 4 },
  timerLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  barraFondo: { width: '100%', height: 6, borderRadius: 3, overflow: 'hidden' },
  barraProgreso: { height: '100%', borderRadius: 3 },
  btnRefrescar: { width: '100%', height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  btnRefrescarTexto: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 }
});