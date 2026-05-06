import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, StyleSheet, ScrollView } from 'react-native';
import { Categoria, Accion } from './types';
import * as ImagePicker from 'expo-image-picker'; 
const API_BASE = 'https://proyectocbtis-production.up.railway.app';

interface Props {
  categoria: Categoria;
  accion: Accion;
}

export const FormularioACME = ({ categoria, accion }: Props) => {
  const [busqueda, setBusqueda] = useState('');
  const [encontrado, setEncontrado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [formData, setFormData] = useState<any>({});

  const [fotoUri, setFotoUri] = useState<string | null>(null);
  useEffect(() => {
    setEncontrado(accion === 'A');
    setFormData({});
    setBusqueda('');
  }, [categoria, accion]);

  // --- VALIDACIÓN DE DATOS ---
  const validarFormulario = () => {
    const campos = Object.values(formData);
    const llaves = Object.keys(formData);
    
    // Definir cuántos campos esperamos según la categoría
    const minCampos = categoria.toLowerCase() === 'alumnos' ? 5 : categoria.toLowerCase() === 'maestros' ? 5 : 3;

    if (llaves.length < minCampos || campos.some(v => v === undefined || v === '')) {
      Alert.alert('Datos Incompletos', 'Por favor rellena todos los campos antes de continuar.');
      return false;
    }
    return true;
  };

  const buscarRegistro = async () => {
    if (!busqueda) return Alert.alert('Error', 'Ingresa el Identificador');
    setCargando(true);
    try {
      const cat = categoria.toLowerCase();
      const res = await fetch(`${API_BASE}/api/admin/${cat}/${busqueda.trim()}`);
      const data = await res.json();

      if (res.ok) {
        // Aseguramos que los datos se carguen correctamente al estado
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

  const handleEjecutar = async () => {
    if (!validarFormulario()) return;

    setCargando(true);
    const esAlta = accion === 'A';
    const metodo = esAlta ? 'POST' : 'PUT';
    const cat = categoria.toLowerCase();
    
    // Para Alumnos la búsqueda es por no_control, para el resto por ID
    const idUrl = cat === 'alumnos' ? formData.no_control : busqueda.trim();
    
    const url = esAlta 
      ? `${API_BASE}/api/admin/${cat}` 
      : `${API_BASE}/api/admin/${cat}/${idUrl}`;

    try {
      const res = await fetch(url, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (res.ok) {
        Alert.alert('✅ Éxito', data.mensaje || 'Operación realizada');
        if(esAlta) setFormData({}); // Limpiar si es nuevo
      } else {
        Alert.alert('Error de BD', data.mensaje || 'Error al guardar');
      }
    } catch (e) {
      Alert.alert('Error', 'Fallo de red');
    } finally {
      setCargando(false);
    }
  };
// --- LÓGICA DE SELECCIÓN DE IMAGEN ---
  const seleccionarFoto = async () => {
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!granted) return Alert.alert('Permiso denegado', 'Necesitamos acceso a tus fotos.');

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
  }
  // --- LÓGICA DE SUBIDA DE FOTO ---
const subirFoto = async (noControl: string) => {
  if (!fotoUri) return;

  try {
    const formDataFoto = new FormData();
    
    // IMPORTANTE: El primer argumento debe ser 'foto' 
    // porque así lo buscas en Python: request.files['foto']
    formDataFoto.append('foto', {
      uri: fotoUri,
      type: 'image/jpeg', // Tu backend acepta jpeg, png o webp
      name: `perfil_${noControl}.jpg`,
    } as any);

    const res = await fetch(`${API_BASE}/api/upload_foto/${noControl}`, {
      method: 'POST',
      body: formDataFoto,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    const data = await res.json();
    
    if (res.ok) {
      console.log("Foto guardada en la base de datos");
    } else {
      Alert.alert("Aviso", "Datos guardados, pero la foto no: " + data.mensaje);
    }
  } catch (e) {
    console.error("Error de red al subir imagen:", e);
    Alert.alert("Error", "No se pudo conectar con el servidor para subir la foto.");
  }
};

  const renderCampos = () => {
    const updateField = (key: string, val: string) => setFormData({ ...formData, [key]: val });

    if (categoria.toLowerCase() === 'alumnos') {
      return (
        <View>
          <InputField label="NÚMERO DE CONTROL" value={formData.no_control} onChange={(v: string) => updateField('no_control', v)} />
          <InputField label="NOMBRE" value={formData.nombre} onChange={(v: string) => updateField('nombre', v)} />
          <InputField label="APELLIDO PATERNO" value={formData.ap_paterno} onChange={(v: string) => updateField('ap_paterno', v)} />
          <InputField label="APELLIDO MATERNO" value={formData.ap_materno} onChange={(v: string) => updateField('ap_materno', v)} />
          <InputField label="ID GRUPO (Número)" value={formData.id_grupo?.toString()} onChange={(v: string) => updateField('id_grupo', v)} keyboardType="numeric" />
        </View>
      );
    }

    if (categoria.toLowerCase() === 'maestros') {
      return (
        <View>
          <InputField label="NÚMERO DE MAESTRO" value={formData.no_maestro} onChange={(v: string) => updateField('no_maestro', v)} />
          <InputField label="NOMBRE" value={formData.nombre} onChange={(v: string) => updateField('nombre', v)} />
          <InputField label="APELLIDO PATERNO" value={formData.ap_paterno} onChange={(v: string) => updateField('ap_paterno', v)} />
          <InputField label="CONTRASEÑA" value={formData.contrasena} onChange={(v: string) => updateField('contrasena', v)} secureTextEntry={true} />
          <InputField label="ADMIN (0=No, 1=Sí)" value={formData.esAdmin?.toString()} onChange={(v: string) => updateField('esAdmin', v)} keyboardType="numeric" />
        </View>
      );
    }

    if (categoria.toLowerCase() === 'grupos') {
      return (
        <View>
          <InputField label="NOMBRE DEL GRUPO" value={formData.grupo} onChange={(v: string) => updateField('grupo', v)} />
          <InputField label="AULA" value={formData.aula} onChange={(v: string) => updateField('aula', v)} />
          <InputField label="ESPECIALIDAD" value={formData.especialidad} onChange={(v: string) => updateField('especialidad', v)} />
        </View>
      );
    }
  };

  if (!encontrado && (accion === 'M' || accion === 'C' || accion === 'E')) {
    return (
      <View style={styles.formCard}>
        <Text style={styles.label}>BUSCAR {categoria.toUpperCase()} POR ID/CONTROL</Text>
        <TextInput 
          style={styles.input} 
          value={busqueda} 
          onChangeText={setBusqueda} 
          placeholder="Ej: 213080..." 
          placeholderTextColor="#444"
        />
        <TouchableOpacity style={styles.submitBtn} onPress={buscarRegistro} disabled={cargando}>
          {cargando ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>BUSCAR REGISTRO</Text>}
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.formCard}>
      <Text style={styles.sectionTitle}>EDITANDO: {categoria.toUpperCase()}</Text>
      {renderCampos()}
      <TouchableOpacity 
        style={[styles.submitBtn, {marginTop: 10, backgroundColor: cargando ? '#444' : '#9e2323'}]} 
        onPress={handleEjecutar} 
        disabled={cargando}
      >
        {cargando ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>CONFIRMAR OPERACIÓN</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
};

interface InputFieldProps {
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: "default" | "numeric";
}

const InputField = ({ label, value, onChange, secureTextEntry, keyboardType }: InputFieldProps) => (
  <View style={{ marginBottom: 15 }}>
    <Text style={styles.label}>{label}</Text>
    <TextInput 
      style={styles.input} 
      value={value ?? ''} 
      onChangeText={onChange} 
      placeholderTextColor="#222"
      secureTextEntry={secureTextEntry}
      keyboardType={keyboardType || "default"}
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