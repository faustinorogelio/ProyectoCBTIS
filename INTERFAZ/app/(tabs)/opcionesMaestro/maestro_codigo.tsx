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
  const [codigo2fa, setCodigo2fa] = useState('');
  const [materia, setMateria] = useState('Cargando...');

  // 1. CAPTURAMOS EL MAESTRO_ID (Obligatorio para validar el horario actual en el backend)
  const maestroId = Array.isArray(params.maestro_id) 
    ? params.maestro_id[0] 
    : (params.maestro_id ?? '1');
    
  // El nombre de la materia ahora llegará dinámicamente desde el backend si hay clase activa,
  // pero dejamos este estado inicial por si acaso.
  const [materiaDinamica, setMateriaDinamica] = useState(params.materia ?? 'Buscando clase...');

  const [codigo, setCodigo] = useState('----');
  const [segundos, setSegundos] = useState(60);
  const [cargando, setCargando] = useState(false);

  // CARGAR / REFRESCAR CÓDIGO
  const cargarCodigo = async (esManual = false) => {
    if (esManual) setCargando(true); 

    try {
      // 🌟 CAMBIO CLAVE: El GET ahora apunta al endpoint del MAESTRO_ID
      const url = esManual 
        ? `https://proyectocbtis-production.up.railway.app/api/maestro/actualizar_codigo`
        : `https://proyectocbtis-production.up.railway.app/api/maestro/codigo_clase/${maestroId}`;

      // 🌟 CAMBIO CLAVE: El POST ahora envía el 'maestro_id' para que el backend valide el horario
      const configuracion = esManual ? {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ maestro_id: parseInt(maestroId) }) 
      } : { 
        method: 'GET' 
      };

      const res = await fetch(url, configuracion);
      const textoRespuesta = await res.text();
      
      let data;
      try {
        data = JSON.parse(textoRespuesta);
      } catch (e) {
        setCodigo("ERR");
        setSegundos(0);
        Alert.alert(
          "Error en Servidor",
          `Código HTTP: ${res.status}\n\nRespuesta:\n${textoRespuesta.substring(0, 150)}`
        );
        return;
      }
      
      if (res.ok && data.status === "success") {
        setCodigo(data.codigo_2fa);
        setSegundos(data.segundos_restantes ?? 60);
        // Si el backend nos regresa el nombre de la materia activa de esta hora, lo asignamos
        if (data.materia) {
          setMateriaDinamica(data.materia);
        }
      } else {
        setCodigo("ERR");
        setSegundos(0);
        // El backend enviará el mensaje: "No tienes ninguna clase programada o activa en este horario."
        Alert.alert("Control de Horario", data.mensaje || "Esta clase no está activa.");
      }
    } catch (e: any) {
      console.error(e);
      setCodigo("RE-CON");
      Alert.alert("Error de Red", "No se logró conectar con Railway.");
    } finally {

      setCargando(false);
    }
  };

  // Se ejecuta al montar usando el maestroId seguro
  useEffect(() => {
    if (!maestroId) return;

    // 1. Aquí puedes activar tu estado de carga si lo necesitas
    // setCargando(true); 

    fetch(`https://proyectocbtis-production.up.railway.app/api/maestro/codigo_clase/${maestroId}`)
      .then(res => res.json())
      .then(data => {
        if (data.status === "success") {
          // 2. Guardamos los datos reales del backend en los estados del componente
          setCodigo2fa(data.codigo_2fa);       // Guarda el código generado (ej: "4839")
          setMateria(data.materia);           // Guarda el nombre real de la materia activa
          setSegundos(data.segundos_restantes); // Guarda el tiempo restante del token (60s)
        } else {
          // Si el backend responde con un error (ej: fuera de horario)
          console.warn(data.mensaje);
          // Aquí podrías mostrar un Alert o un mensaje en pantalla indicando que no hay clase activa
        }
      })
      .catch(err => console.error("Error al obtener código:", err))
      .finally(() => {
        // Desactivar estado de carga si aplica
        // setCargando(false);
      });
  }, [maestroId]);

  // CONTADOR TEMPORAL
  useEffect(() => {
    const contador = setInterval(() => {
      setSegundos((prev) => {
        if (prev <= 0) {
          return 0; 
        }
        
        if (prev === 1) {
          cargarCodigo(false);
          return 60;
        }
        
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(contador);
  }, [maestroId]);

  const porcentajeBarra = Math.max(0, Math.min(100, (segundos / 60) * 100));

  return (
    <View style={[styles.container, { backgroundColor: C.bg }]}>
      
      <TouchableOpacity 
        style={styles.btnVolver} 
        onPress={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.push('/(tabs)/maestro_dashboard');
          }
        }}
      >
        <Text style={[styles.btnVolverTexto, { color: C.textMuted }]}>
          ➔ VOLVER AL PANEL
        </Text>
      </TouchableOpacity>

      <View style={[styles.card, { backgroundColor: C.card, borderColor: C.border }]}>
        {/* 🌟 AHORA MUESTRA LA MATERIA QUE CORRESPONDE A ESTA HORA SEGÚN FLASK */}
        <Text style={[styles.materiaTag, { color: C.accent }]}>{String(materiaDinamica).toUpperCase()}</Text>
        <Text style={[styles.title, { color: C.text }]}>Código de Asistencia Autoadministrado</Text>
        <Text style={[styles.subtitle, { color: C.textMuted }]}>
          Los alumnos deben introducir este token temporal en sus aplicaciones móviles. Asegúrese de mantener la pantalla activa durante el pase de lista.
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
            {segundos <= 0 
              ? "❌ TOKEN EXPIRADO / FUERA DE HORARIO"
              : segundos <= 10 
                ? `⚠️ EXPIRANDO EN: ${segundos}s` 
                : `El token cambiará automáticamente en: ${segundos}s`
            }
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
          onPress={() => cargarCodigo(true)}
          disabled={cargando || segundos === 0}
        >
          <Text style={styles.btnRefrescarTexto}>FORZAR NUEVO CÓDIGO</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  btnVolver: { position: 'absolute', top: 60, left: 20, padding: 10 , zIndex: 99 },
  btnVolverTexto: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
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