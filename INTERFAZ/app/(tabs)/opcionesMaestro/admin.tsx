import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Switch, Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

export default function AdminScreen() {
  const params = useLocalSearchParams();
  const [seccion, setSeccion] = useState<'maestro' | 'alumno'>('maestro');
  
  // Estados para el formulario
  const [id, setId] = useState('');
  const [nombre, setNombre] = useState('');
  const [esAdmin, setEsAdmin] = useState(false);

  // Datos extraídos para el HamburgerMaestro
  const numEmpleado = String(params.numEmpleado ?? '');
  const n = String(params.nombre ?? '');
  const ap = `${params.apellido ?? ''}`.trim();
  const materia = String(params.materia ?? '');

  const handleGuardar = () => {
    // Aquí irá tu fetch a /api/admin/update_user
    Alert.alert("Guardado", `Usuario ${id} actualizado correctamente.`);
  };

  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materia} params={params}>
      <ScrollView style={styles.container}>
        <Text style={styles.title}>Panel Administrativo</Text>

        {/* Selector de tipo */}
        <View style={styles.tabContainer}>
          <TouchableOpacity onPress={() => setSeccion('maestro')} style={[styles.tab, seccion === 'maestro' && styles.activeTab]}>
            <Text style={styles.tabText}>Maestros</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setSeccion('alumno')} style={[styles.tab, seccion === 'alumno' && styles.activeTab]}>
            <Text style={styles.tabText}>Alumnos</Text>
          </TouchableOpacity>
        </View>

        {/* Formulario */}
        <View style={styles.card}>
          <Text style={styles.label}>{seccion === 'maestro' ? 'ID Empleado' : 'No. Control'}</Text>
          <TextInput style={styles.input} value={id} onChangeText={setId} placeholder="Ingrese ID..." placeholderTextColor="#444" />

          <Text style={styles.label}>Nombre</Text>
          <TextInput style={styles.input} value={nombre} onChangeText={setNombre} placeholder="Nombre completo..." placeholderTextColor="#444" />

          {seccion === 'maestro' && (
            <View style={styles.switchRow}>
              <Text style={styles.label}>¿Es Administrador?</Text>
              <Switch value={esAdmin} onValueChange={setEsAdmin} trackColor={{ false: '#333', true: '#9e2323' }} />
            </View>
          )}

          <TouchableOpacity style={styles.saveButton} onPress={handleGuardar}>
            <Text style={styles.saveButtonText}>ACTUALIZAR INFORMACIÓN</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 20 },
  title: { color: '#fff', fontSize: 22, fontWeight: '900', marginBottom: 20 },
  tabContainer: { flexDirection: 'row', marginBottom: 20, backgroundColor: '#111', borderRadius: 8 },
  tab: { flex: 1, padding: 12, alignItems: 'center' },
  activeTab: { backgroundColor: '#9e2323', borderRadius: 8 },
  tabText: { color: '#fff', fontWeight: 'bold' },
  card: { backgroundColor: '#111', padding: 20, borderRadius: 12 },
  label: { color: '#888', fontSize: 12, marginBottom: 5 },
  input: { backgroundColor: '#000', color: '#fff', padding: 12, borderRadius: 8, marginBottom: 15, borderWidth: 1, borderColor: '#222' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  saveButton: { backgroundColor: '#9e2323', padding: 15, borderRadius: 8, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontWeight: 'bold' }
});
