import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, ActivityIndicator, Alert, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Categoria, Accion } from './types';

const API_BASE = 'https://proyectocbtis-production.up.railway.app';

interface Props {
  categoria: Categoria;
  accion: Accion;
}

export const FormularioACME = ({ categoria, accion }: Props) => {
  const [id, setId] = useState('');
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [mostrarFotoManager, setMostrarFotoManager] = useState(false);

  const seleccionarFoto = async () => {
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!granted) return Alert.alert('Error', 'Permiso denegado');
    
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], aspect: [1, 1], quality: 0.7,
    });
    if (!res.canceled) setFotoUri(res.assets[0].uri);
  };

  const ejecutarOperacion = () => {
    Alert.alert("Procesando", `Ejecutando ${accion} en ${categoria} para ID: ${id}`);
  };

  const subirFotoIndividual = async () => {
    if (!id || !fotoUri) return Alert.alert('Error', 'Faltan datos');
    setSubiendo(true);
    try {
      const respuesta = await fetch(fotoUri);
      const blob = await respuesta.blob();
      const formData = new FormData();
      formData.append('foto', blob, 'foto.jpg');

      const res = await fetch(`${API_BASE}/api/upload_foto/${id.trim()}`, {
        method: 'POST',
        body: formData,
      });
      if (res.ok) Alert.alert('✅ Éxito', 'Foto actualizada');
      else Alert.alert('Error', 'No se pudo subir');
    } catch (e) {
      Alert.alert('Error', 'Fallo de red');
    } finally { setSubiendo(false); }
  };

  return (
    <View style={styles.formCard}>
      <Text style={styles.label}>IDENTIFICADOR ({categoria.slice(0,-1)})</Text>
      <TextInput 
        style={styles.input} 
        value={id} 
        onChangeText={setId} 
        placeholder="Ingrese ID..." 
        placeholderTextColor="#444"
      />

      <TouchableOpacity style={styles.submitBtn} onPress={ejecutarOperacion}>
        <Text style={styles.submitBtnText}>EJECUTAR {accion}</Text>
      </TouchableOpacity>

      {/* SECCIÓN DE FOTO OPCIONAL EN MODIFICAR ALUMNOS */}
      {categoria === 'Alumnos' && accion === 'M' && (
        <View style={styles.fotoExtraContainer}>
          <TouchableOpacity 
            style={styles.toggleFotoBtn} 
            onPress={() => setMostrarFotoManager(!mostrarFotoManager)}
          >
            <Text style={styles.toggleFotoText}>
              {mostrarFotoManager ? '✕ CERRAR GESTIÓN DE FOTO' : '📷 GESTIONAR FOTO DE PERFIL (OPCIONAL)'}
            </Text>
          </TouchableOpacity>

          {mostrarFotoManager && (
            <View style={styles.fotoSection}>
              {fotoUri && <Image source={{ uri: fotoUri }} style={styles.preview} />}
              <TouchableOpacity style={styles.miniBtn} onPress={seleccionarFoto}>
                <Text style={styles.miniBtnText}>SELECCIONAR IMAGEN</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.miniBtn, { borderColor: '#4caf7d' }]} 
                onPress={subirFotoIndividual}
                disabled={subiendo}
              >
                {subiendo ? <ActivityIndicator size="small" color="#4caf7d" /> : <Text style={{color: '#4caf7d', fontWeight: 'bold'}}>GUARDAR SOLO FOTO</Text>}
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  formCard: { backgroundColor: '#0a0a0a', padding: 20, borderRadius: 15, borderWidth: 1, borderColor: '#111' },
  label: { color: '#888', fontSize: 10, marginBottom: 8, letterSpacing: 1 },
  input: { backgroundColor: '#000', color: '#fff', padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#222', marginBottom: 20 },
  submitBtn: { backgroundColor: '#9e2323', padding: 18, borderRadius: 8, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontWeight: '900', letterSpacing: 2 },
  fotoExtraContainer: { marginTop: 25, borderTopWidth: 1, borderTopColor: '#1a1a1a', paddingTop: 20 },
  toggleFotoBtn: { padding: 10, alignItems: 'center' },
  toggleFotoText: { color: '#555', fontSize: 11, fontWeight: 'bold' },
  fotoSection: { alignItems: 'center', marginTop: 15 },
  preview: { width: 80, height: 80, borderRadius: 40, marginBottom: 10, borderWidth: 1, borderColor: '#9e2323' },
  miniBtn: { borderWidth: 1, borderColor: '#444', padding: 10, borderRadius: 6, width: '100%', alignItems: 'center', marginBottom: 10 },
  miniBtnText: { color: '#888', fontSize: 11, fontWeight: 'bold' }
});