import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, StyleSheet, ScrollView, Image, Switch } from 'react-native';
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
    setFotoUri(null); // Resetear foto al cambiar
  }, [categoria, accion]);

  const seleccionarFoto = async () => {
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!granted) return Alert.alert('Error', 'Permiso denegado');

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!res.canceled) {
      setFotoUri(res.assets[0].uri);
    }
  };
  
  const subirFoto = async (noControl: string) => {
  if (!fotoUri) return;

  try {
    const formDataFoto = new FormData();

    // --- SOLUCIÓN PARA WEB ---
    if (fotoUri.startsWith('data:') || fotoUri.startsWith('blob:') || fotoUri.startsWith('http')) {
      const response = await fetch(fotoUri);
      const blob = await response.blob();
      formDataFoto.append('foto', blob, `perfil_${noControl}.jpg`);
    } else {
      // --- SOLUCIÓN PARA MÓVIL (Android/iOS) ---
      formDataFoto.append('foto', {
        uri: fotoUri,
        name: `perfil_${noControl}.jpg`,
        type: 'image/jpeg',
      } as any);
    }

    const res = await fetch(`${API_BASE}/api/upload_foto/${noControl}`, {
      method: 'POST',
      body: formDataFoto,
      // IMPORTANTE: No pongas el Header de Content-Type. 
      // El navegador/sistema lo pondrá automáticamente con el "boundary" necesario.
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.mensaje);
    
    console.log("Subida exitosa en servidor");

  } catch (e) {
    console.error("Error detallado:", e);
    throw e;
  }
};
  const validarFormulario = () => {
    const llaves = Object.keys(formData);
    const minCampos = categoria.toLowerCase() === 'alumnos' ? 5 : categoria.toLowerCase() === 'maestros' ? 5 : 3;
    if (llaves.length < minCampos) {
      Alert.alert('Datos Incompletos', 'Rellena todos los campos.');
      return false;
    }
    return true;
  };

  const buscarRegistro = async () => {
  if (!busqueda) return Alert.alert('Error', 'Ingresa el ID');
  setCargando(true);
  try {
    const res = await fetch(`${API_BASE}/api/admin/${categoria.toLowerCase()}/${busqueda.trim()}`);
    const data = await res.json();

    if (res.ok) {
      setFormData(data.datos || data);
      setEncontrado(true);

      // Si es alumno, cargamos la foto directamente de tu nueva ruta get_foto
      if (categoria.toLowerCase() === 'alumnos') {
        const urlFoto = `${API_BASE}/api/get_foto/${busqueda.trim()}?t=${new Date().getTime()}`;
        setFotoUri(urlFoto);
      }
    } else {
      Alert.alert('Error', data.mensaje);
    }
  } catch (e) { Alert.alert('Error', 'Error de red'); }
  finally { setCargando(false); }
};

  const handleEjecutar = async () => {
    if (!validarFormulario()) return;
    setCargando(true);

    const esAlta = accion === 'A';
    const cat = categoria.toLowerCase();
    
    // Usamos el valor de búsqueda como ID original para la URL
    const idOriginal = busqueda.trim();
    const url = esAlta 
      ? `${API_BASE}/api/admin/${cat}` 
      : `${API_BASE}/api/admin/${cat}/${idOriginal}`;

    try {
      // PASO 1: Guardar datos (Nombre, Apellidos, etc.)
      const res = await fetch(url, {
        method: esAlta ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (res.ok) {
        // PASO 2: Si es Alumno y hay una foto nueva seleccionada, subirla
        if (cat === 'alumnos' && fotoUri) {
          // Usamos formData.no_control por si se acaba de crear uno nuevo o se cambió
          const controlParaFoto = formData.no_control; 
          await subirFoto(controlParaFoto);
        }
        
        Alert.alert('✅ Éxito', 'Datos y fotografía actualizados');
        if (esAlta) { setFormData({}); setFotoUri(null); }
      } else {
        Alert.alert('Error', data.mensaje);
      }
    } catch (e) {
      Alert.alert('Error', 'Fallo de conexión con el servidor');
    } finally {
      setCargando(false);
    }
  };
  const renderCampos = () => {
   const updateField = (key: string, val: any) => setFormData({ ...formData, [key]: val });
    const isReadOnly = accion === 'C' || accion === 'E';

    if (categoria.toLowerCase() === 'alumnos') {
      return (
        <View>
          {/* BOTÓN DE FOTO (Solo Alumnos) */}
          <View style={styles.fotoContainer}>
          <TouchableOpacity 
              style={styles.fotoCircle} 
              onPress={seleccionarFoto}
              disabled={isReadOnly} 
            ></TouchableOpacity>
            <TouchableOpacity style={styles.fotoCircle} onPress={seleccionarFoto}>
              {fotoUri ? (
                <Image source={{ uri: fotoUri }} style={styles.fotoImage} />
              ) : (
                <Text style={styles.fotoText}>📷{'\n'}FOTO</Text>
              )}
            </TouchableOpacity>
              <Text style={styles.label}>{isReadOnly ? 'VISTA DE PERFIL' : 'TOCA PARA SELECCIONAR'}</Text>
          </View>

          <InputField label="NÚMERO DE CONTROL" value={formData.no_control} onChange={(v: string) => updateField('no_control', v)} editable={!isReadOnly} />
          <InputField label="NOMBRE" value={formData.nombre} onChange={(v: string) => updateField('nombre', v)} editable={!isReadOnly} />
          <InputField label="APELLIDO PATERNO" value={formData.ap_paterno} onChange={(v: string) => updateField('ap_paterno', v)} editable={!isReadOnly} />
          <InputField label="APELLIDO MATERNO" value={formData.ap_materno} onChange={(v: string) => updateField('ap_materno', v)} editable={!isReadOnly} />
          <InputField label="ID GRUPO (Número)" value={formData.id_grupo?.toString()} onChange={(v: string) => updateField('id_grupo', v)} keyboardType="numeric" editable={!isReadOnly} />
        </View>
      );
    }
    
    // ... (El código de maestros y grupos queda igual al anterior)
   if (categoria.toLowerCase() === 'maestros') {
  return (
    <View>
      <InputField label="NÚMERO DE MAESTRO" value={formData.no_maestro} onChange={(v: string) => updateField('no_maestro', v)} editable={!isReadOnly} />
      <InputField label="NOMBRE" value={formData.nombre} onChange={(v: string) => updateField('nombre', v)} editable={!isReadOnly} />
      <InputField label="APELLIDO PATERNO" value={formData.ap_paterno} onChange={(v: string) => updateField('ap_paterno', v)} editable={!isReadOnly} />
      <InputField label="CONTRASEÑA" value={formData.contrasena} onChange={(v: string) => updateField('contrasena', v)} secureTextEntry={true} editable={!isReadOnly} />
      
      {/* --- CASILLA DE VERIFICACIÓN PARA ADMIN --- */}
      <View style={styles.checkboxContainer}>
        <View>
          <Text style={styles.label}>PERMISOS DE ADMINISTRADOR</Text>
          <Text style={{ color: '#555', fontSize: 10 }}>{formData.esAdmin ? 'TIENE ACCESO TOTAL' : 'ACCESO LIMITADO'}</Text>
        </View>
        <Switch
          trackColor={{ false: '#222', true: '#9e2323' }}
          thumbColor={formData.esAdmin ? '#fff' : '#444'}
          ios_backgroundColor="#222"
          onValueChange={(value) => updateField('esAdmin', value ? 1 : 0)} // Guardamos como 1 o 0 para tu API
          value={!!formData.esAdmin} // Convierte 1 en true y 0 en false
          disabled={isReadOnly}
        />
      </View>
    </View>
  );
}

    if (categoria.toLowerCase() === 'grupos') {
      return (
        <View>
          <InputField label="NOMBRE DEL GRUPO" value={formData.grupo} onChange={(v: string) => updateField('grupo', v)} editable={!isReadOnly} />
          <InputField label="AULA" value={formData.aula} onChange={(v: string) => updateField('aula', v)} editable={!isReadOnly} />
          <InputField label="ESPECIALIDAD" value={formData.especialidad} onChange={(v: string) => updateField('especialidad', v)} editable={!isReadOnly} />
        </View>
      );
    }
  };

  // --- BUSCADOR ---
  if (!encontrado && (accion === 'M' || accion === 'C' || accion === 'E')) {
    return (
      <View style={styles.formCard}>
        <Text style={styles.label}>BUSCAR {categoria.toUpperCase()}</Text>
        <TextInput style={styles.input} value={busqueda} onChangeText={setBusqueda} placeholder="ID..." placeholderTextColor="#444" />
        <TouchableOpacity style={styles.submitBtn} onPress={buscarRegistro}>
           <Text style={styles.submitBtnText}>BUSCAR</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.formCard}>
      <Text style={styles.sectionTitle}>{accion === 'A' ? 'AGREGAR' : 'MODIFICAR'} {categoria.toUpperCase()}</Text>
      {renderCampos()}
      <TouchableOpacity 
        style={[styles.submitBtn, {marginTop: 20}]} 
        onPress={handleEjecutar} 
        disabled={cargando}
      >
        {cargando ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>CONFIRMAR</Text>}
      </TouchableOpacity>
      <View style={{height: 50}} />
    </ScrollView>
  );
};

// --- COMPONENTES AUXILIARES ---
const InputField = ({ label, value, onChange, secureTextEntry, keyboardType, editable = true }: any) => (
  <View style={{ marginBottom: 15 }}>
    <Text style={styles.label}>{label}</Text>
    <TextInput 
      style={[
        styles.input, 
        !editable && { backgroundColor: '#151515', color: '#888', borderColor: '#333' } // Color más oscuro si está bloqueado
      ]} 
      value={value ?? ''} 
      onChangeText={onChange} 
      placeholderTextColor="#222"
      secureTextEntry={secureTextEntry}
      keyboardType={keyboardType || "default"}
      editable={editable} // <--- PROPIEDAD CLAVE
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
  checkboxContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#000',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#222',
    marginTop: 10,
    marginBottom: 15
  },
  // ESTILOS FOTO
  fotoContainer: { alignItems: 'center', marginBottom: 20 },
  fotoCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#111', borderWidth: 2, borderColor: '#9e2323', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  fotoImage: { width: '100%', height: '100%' },
  fotoText: { color: '#9e2323', fontSize: 10, textAlign: 'center', fontWeight: 'bold' }
});