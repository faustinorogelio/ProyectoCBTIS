import React, { useState, useEffect, useRef } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  Animated, ActivityIndicator, Alert 
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

// Asegúrate de que esta IP sea la de tu compu en la red local
const API_URL = "http://192.168.1.XX:5000"; 

export default function LoginScreen() {
  const { rol } = useLocalSearchParams(); // Recibe 'alumno' o 'maestro'
  const router = useRouter();
  
  // Determinamos el tipo de usuario de una vez
  const esMaestro = rol === 'maestro';
  
  // Estados
  const [usuarioID, setUsuarioID] = useState(""); // Aquí guardamos Nómina o Control
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  
  // Animación de entrada
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const manejarLogin = async () => {
    setErrorMsg("");
    
    if (!usuarioID) {
      setErrorMsg(esMaestro ? "Ingresa tu número de maestro" : "Ingresa tu número de control");
      return;
    }

    setLoading(true);

    try {
      // 1. Elegimos la ruta de la API según el rol
      const endpoint = esMaestro ? `/api/login_maestro/${usuarioID}` : `/api/login_alumno/${usuarioID}`;
      
      const response = await fetch(`${API_URL}${endpoint}`);
      
      if (response.status === 404) {
        setErrorMsg(esMaestro ? "Número de maestro no encontrado" : "El alumno no existe");
        setLoading(false);
        return;
      }

      if (!response.ok) throw new Error("Error en el servidor");

      const datos = await response.json();
      setLoading(false);

      // 2. Redirección inteligente al Dashboard correspondiente
      if (esMaestro) {
        router.replace({
          pathname: "./maestro_dashboard",
          params: { nombre: datos.n, id: usuarioID }
        });
      } else {
        router.replace({
          pathname: "./alumno_dashboard",
          params: { 
            nombre: datos.n, 
            grupo: datos.g, 
            numControl: usuarioID 
          }
        });
      }

    } catch (error) {
      setLoading(false);
      setErrorMsg("Error de conexión. Revisa el servidor.");
      console.error(error);
    }
  };

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      <Text style={styles.subtitle}>{esMaestro ? "PERSONAL DOCENTE" : "ESTUDIANTES"}</Text>
      <Text style={styles.title}>CBTis 149</Text>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>
          {esMaestro ? "Número de Maestro (Nómina)" : "Número de Control"}
        </Text>
        <TextInput
          style={styles.input}
          placeholder="Ej. 123456"
          placeholderTextColor="#666"
          keyboardType="numeric"
          value={usuarioID}
          onChangeText={setUsuarioID}
        />
      </View>

      {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

      <TouchableOpacity 
        style={[styles.button, { backgroundColor: esMaestro ? '#2c3e50' : '#9e2323' }]} 
        onPress={manejarLogin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>INICIAR SESIÓN</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Text style={styles.backText}>← Volver</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 40,
  },
  subtitle: {
    color: '#aaa',
    fontSize: 14,
    letterSpacing: 2,
  },
  inputContainer: {
    width: '100%',
    marginBottom: 20,
  },
  label: {
    color: '#fff',
    marginBottom: 8,
    fontSize: 14,
  },
  input: {
    width: '100%',
    height: 55,
    backgroundColor: '#111',
    borderRadius: 10,
    paddingHorizontal: 15,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#333',
  },
  button: {
    width: '100%',
    height: 55,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorText: {
    color: '#ff4444',
    marginBottom: 15,
    textAlign: 'center',
  },
  backBtn: {
    marginTop: 30,
  },
  backText: {
    color: '#666',
  }
});