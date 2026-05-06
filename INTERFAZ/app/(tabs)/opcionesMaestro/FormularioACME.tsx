import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, ActivityIndicator, Alert, StyleSheet, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Categoria, Accion } from './types';

const API_BASE = 'https://proyectocbtis-production.up.railway.app';

interface Props {
  categoria: Categoria;
  accion: Accion;
}

export const FormularioACME = ({ categoria, accion }: Props) => {
  // Estados de control
  const [busqueda, setBusqueda] = useState('');
  const [encontrado, setEncontrado] = useState(false);
  const [cargando, setCargando] = useState(false);
  
  // Estado para los datos del formulario (dinámico)
  const [formData, setFormData] = useState<any>({});
  
  // Estados para fotos
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [subiendoFoto, setSubiendoFoto] = useState(false);

  // Limpiar el formulario cuando cambie la categoría o la acción
  useEffect(() => {
    setEncontrado(accion === 'A'); // Si es Agregar, ya lo damos por "encontrado" para mostrar campos
    setFormData({});
    setBusqueda('');
    setFotoUri(null);
  }, [categoria, accion]);

  // --- LÓGICA DE BÚSQUEDA (Para C, M, E) ---
  const buscarRegistro = async () => {
    if (!busqueda) return Alert.alert('Error', 'Ingresa el Identificador');
    setCargando(true);
    try {
      const cat = categoria.toLowerCase();
      const res = await fetch(`${API_BASE}/api/admin/${cat}/${busqueda.trim()}`);
      const data = await res.json();

      if (res.ok) {
        setFormData(data.datos || data);
        setEncontrado(true);
      } else {
        Alert.alert('Error', data.mensaje || 'No se encontró el registro');
      }
    } catch (e) {
      Alert.alert('Error', 'Error de conexión');
    } finally {
      setCargando(false);
    }
  };

  // --- LÓGICA DE GUARDADO/ACTUALIZACIÓN ---
  const handleEjecutar = async () => {
    setCargando(true);
    const metodo = accion === 'A' ? 'POST' : 'PUT';
    const cat = categoria.toLowerCase();
    const url = accion === 'A' 
      ? `${API_BASE}/api/admin/${cat}` 
      : `${API_BASE}/api/admin/${cat}/${busqueda.trim()}`;

    try {
      const res = await fetch(url, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (res.ok) Alert.alert('✅ Éxito', data.mensaje);
      else Alert.alert('Error', data.mensaje);
    } catch (e) {
      Alert.alert('Error', 'Fallo de red');
    } finally {
      setCargando(false);
    }
  };

  // --- COMPONENTES DE CAMPOS DINÁMICOS ---
  const renderCampos = () => {
    const updateField = (key: string, val: string) => setFormData({ ...formData, [key]: val });

    if (categoria.toLowerCase() === 'alumnos') {
      return (
        <View>
          <InputField label="NÚMERO DE CONTROL" value={formData.no_control} onChange={(v) => updateField('no_control', v)} />
          <InputField label="NOMBRE" value={formData.nombre} onChange={(v) => updateField('nombre', v)} />
          <InputField label="APELLIDO PATERNO" value={formData.ap_paterno} onChange={(v) => updateField('ap_paterno', v)} />
          <InputField label="APELLIDO MATERNO" value={formData.ap_materno} onChange={(v) => updateField('ap_materno', v)} />
          <InputField label="ID GRUPO" value={formData.id_grupo?.toString()} onChange={(v) => updateField('id_grupo', v)} />
        </View>
      );
    }

    if (categoria.toLowerCase() === 'maestros') {
      return (
        <View>
          <InputField label="NÚMERO DE MAESTRO" value={formData.no_maestro} onChange={(v) => updateField('no_maestro', v)} />
          <InputField label="NOMBRE" value={formData.nombre} onChange={(v) => updateField('nombre', v)} />
          <InputField label="APELLIDO PATERNO" value={formData.ap_paterno} onChange={(v) => updateField('ap_paterno', v)} />
          <InputField label="CONTRASEÑA" value={formData.contrasena} onChange={(v) => updateField('contrasena', v)} />
          <InputField label="ADMIN (0 o 1)" value={formData.esAdmin?.toString()} onChange={(v) => updateField('esAdmin', v)} />
        </View>
      );
    }

    if (categoria.toLowerCase() === 'grupos') {
      return (
        <View>
          <InputField label="GRUPO (Ej: 6-A)" value={formData.grupo} onChange={(v) => updateField('grupo', v)} />
          <InputField label="AULA" value={formData.aula} onChange={(v) => updateField('aula', v)} />
          <InputField label="ESPECIALIDAD" value={formData.especialidad} onChange={(v) => updateField('especialidad', v)} />
        </View>
      );
    }
  };

  // --- VISTA INICIAL: BUSCADOR ---
  if (!encontrado && (accion === 'M' || accion === 'C' || accion === 'E')) {
    return (
      <View style={styles.formCard}>
        <Text style={styles.label}>BUSCAR {categoria.toUpperCase()} POR ID</Text>
        <TextInput 
          style={styles.input} 
          value={busqueda} 
          onChangeText={setBusqueda} 
          placeholder="Escriba aquí..." 
          placeholderTextColor="#444"
        />
        <TouchableOpacity style={styles.submitBtn} onPress={buscarRegistro} disabled={cargando}>
          {cargando ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>BUSCAR PARA {accion}</Text>}
        </TouchableOpacity>
      </View>
    );
  }

  // --- VISTA FINAL: FORMULARIO DE DATOS ---
  return (
    <ScrollView style={styles.formCard}>
      <Text style={styles.sectionTitle}>DATOS DE {categoria.toUpperCase()}</Text>
      
      {renderCampos()}

      {(accion === 'A' || accion === 'M') && (
        <TouchableOpacity style={[styles.submitBtn, {marginTop: 10}]} onPress={handleEjecutar} disabled={cargando}>
          <Text style={styles.submitBtnText}>{accion === 'A' ? 'REGISTRAR NUEVO' : 'GUARDAR CAMBIOS'}</Text>
        </TouchableOpacity>
      )}

      {/* Solo mostramos gestión de fotos si es alumno y estamos editando */}
      {categoria.toLowerCase() === 'alumnos' && accion === 'M' && (
          <Text style={{color: '#444', fontSize: 10, marginTop: 20, textAlign: 'center'}}>
             La foto se gestiona de forma independiente
          </Text>
      )}
    </ScrollView>
  );
};
// Definimos los tipos de las Props para evitar el error de 'any'
interface InputFieldProps {
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
}

const InputField = ({ label, value, onChange }: InputFieldProps) => (
  <View style={{ marginBottom: 15 }}>
    <Text style={styles.label}>{label}</Text>
    <TextInput 
      style={styles.input} 
      value={value ?? ''} // Si el valor es undefined, ponemos string vacío
      onChangeText={onChange} 
      placeholderTextColor="#222"
    />
  </View>
);


const styles = StyleSheet.create({
  formCard: { backgroundColor: '#0a0a0a', padding: 20, borderRadius: 15, borderWidth: 1, borderColor: '#111' },
  label: { color: '#888', fontSize: 10, marginBottom: 5, letterSpacing: 1, fontWeight: 'bold' },
  sectionTitle: { color: '#9e2323', fontSize: 14, fontWeight: '900', marginBottom: 20, letterSpacing: 1 },
  input: { backgroundColor: '#000', color: '#fff', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#222' },
  submitBtn: { backgroundColor: '#9e2323', padding: 18, borderRadius: 8, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontWeight: '900', letterSpacing: 2 },
});