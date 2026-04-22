import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect } from 'react';

export default function DashboardAlumno() {
  // Recibimos los datos que pasamos desde el Login
  // Al principio de tu función DashboardAlumno
    const [hasMounted, setHasMounted] = useState(false);
    const [aleatorio, setAleatorio] = useState('');

    const params = useLocalSearchParams();

    const numControl = Array.isArray(params.numControl) ? params.numControl[0] : params.numControl;
    const n = Array.isArray(params.nombre) ? params.nombre[0] : params.nombre;
    const g = Array.isArray(params.grupo) ? params.grupo[0] : params.grupo;  
    const ap = Array.isArray(params.apellido) ? params.apellido[0] : params.apellido; 
    
    const router = useRouter();



  

    useEffect(() => {
    
      const nuevoCodigo = Math.random().toString(36).substring(2,8).toUpperCase();
      setAleatorio(nuevoCodigo);
    setHasMounted(true);
  }, []);


  if (!hasMounted) {
    return <View style={{ flex: 1, backgroundColor: '#000' }} />; 
  }
  
  // Esta es la ruta de tu servidor en Railway que genera la imagen
  const qrUrl = `https://proyectocbtis-production.up.railway.app/api/get_qr/${numControl}/${aleatorio}`;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Cabecera de bienvenida */}
      <View style={styles.header}>
        <Text style={styles.greeting}>¡Hola, {n}!</Text>
        <Text style={styles.subtitle}>Panel de Estudiante</Text>
      </View>

      {/* Tarjeta de Información */}
      <View style={styles.card}>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Grupo:</Text>
          <Text style={styles.value}>{g}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>No. Control:</Text>
          <Text style={styles.value}>{numControl}</Text>
        </View>
        <Text style={styles.fullName}>{n} {ap}</Text>
      </View>

      {/* Sección del QR */}
      <View style={styles.qrSection}>
        <Text style={styles.qrInstruction}>Presenta este código para tu asistencia</Text>
        <View style={styles.qrWrapper}>
          <Image 
            source={{ uri: qrUrl }} 
            style={styles.qrImage}
            key={numControl} // Fuerza la recarga si cambia el usuario
          />
        </View>
      </View>

      {/* Botón de Salida */}
      <TouchableOpacity 
        style={styles.logoutButton} 
        onPress={() => router.replace('/')}
      >
        <Text style={styles.logoutText}>Cerrar Sesión</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  greeting: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#9e2323', // Guinda CBTis
  },
  subtitle: {
    color: '#666',
    fontSize: 14,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  card: {
    width: '100%',
    backgroundColor: '#111',
    borderRadius: 15,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#9e2323',
    marginBottom: 40,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  label: {
    color: '#555',
    fontWeight: 'bold',
  },
  value: {
    color: '#fff',
  },
  fullName: {
    color: '#fff',
    fontSize: 18,
    marginTop: 10,
    fontWeight: '600',
  },
  qrSection: {
    alignItems: 'center',
    width: '100%',
  },
  qrInstruction: {
    color: '#aaa',
    marginBottom: 20,
    fontSize: 14,
  },
  qrWrapper: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 20,
    elevation: 10,
  },
  qrImage: {
    width: 220,
    height: 220,
  },
  logoutButton: {
    marginTop: 'auto',
    padding: 20,
  },
  logoutText: {
    color: '#9e2323',
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
});