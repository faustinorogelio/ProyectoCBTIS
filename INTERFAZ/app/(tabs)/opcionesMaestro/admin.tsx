import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

const API_BASE = 'https://proyectocbtis-production.up.railway.app';

export default function AdminProtocoloACME() {
  const params = useLocalSearchParams();
  
  // Estados de navegación interna
  const [categoria, setCategoria] = useState<'' | 'Alumnos' | 'Maestros' | 'Grupos'>('');
  const [accion, setAccion] = useState<'' | 'A' | 'C' | 'M' | 'E'>('');

  // Datos para el Hamburger
  const n = String(params.nombre ?? '');
  const ap = `${params.apellido_paterno ?? ''} ${params.apellido_materno ?? ''}`.trim();
  const numEmpleado = String(params.numEmpleado ?? '');

  const resetProceso = () => {
    setCategoria('');
    setAccion('');
  };

  // Estados para subida de foto de alumno
  const [noControlFoto, setNoControlFoto] = useState('');
  const [fotoUri, setFotoUri]             = useState<string | null>(null);
  const [fotoBase64, setFotoBase64]       = useState<string | null>(null);
  const [subiendoFoto, setSubiendoFoto]   = useState(false);

  // Seleccionar imagen de la galería
  const seleccionarFoto = async () => {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert('Permiso requerido', 'Se necesita acceso a la galería para seleccionar una foto.');
      return;
    }
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });
    if (!resultado.canceled && resultado.assets.length > 0) {
      const asset = resultado.assets[0];
      setFotoUri(asset.uri);
      setFotoBase64(asset.base64 ?? null);
    }
  };

  // Enviar foto al servidor
  const subirFoto = async () => {
    if (!noControlFoto.trim()) {
      Alert.alert('Error', 'Ingresa el número de control del alumno.');
      return;
    }
    if (!fotoBase64) {
      Alert.alert('Error', 'Selecciona una foto primero.');
      return;
    }
    setSubiendoFoto(true);
    try {
      const respuesta = await fetch(`${API_BASE}/api/admin/foto_alumno/${noControlFoto.trim()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ foto_base64: fotoBase64 }),
      });
      const json = await respuesta.json();
      if (respuesta.ok) {
        Alert.alert('✅ Listo', `Foto del alumno ${noControlFoto} actualizada correctamente.`);
        setNoControlFoto('');
        setFotoUri(null);
        setFotoBase64(null);
      } else {
        Alert.alert('Error', json.mensaje ?? 'No se pudo subir la foto.');
      }
    } catch (e) {
      Alert.alert('Error de red', 'No se pudo conectar al servidor.');
    } finally {
      setSubiendoFoto(false);
    }
  };

  // Renderiza el menú principal de categorías
  if (categoria === '') {
    return (
      <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} params={params}>
        <View style={styles.container}>
          <Text style={styles.mainTitle}>PANEL ADMINISTRATIVO</Text>
          <Text style={styles.subtitle}>Seleccione una entidad para gestionar:</Text>
          
          {['Alumnos', 'Maestros', 'Grupos'].map((item) => (
            <TouchableOpacity 
              key={item} 
              style={styles.menuCard} 
              onPress={() => setCategoria(item as any)}
            >
              <Text style={styles.menuCardText}>{item.toUpperCase()}</Text>
              <Text style={styles.menuCardArrow}>→</Text>
            </TouchableOpacity>
          ))}
        </View>
      </HamburgerMaestro>
    );
  }

  // Renderiza el protocolo ACME para la categoría seleccionada
  if (accion === '') {
    return (
      <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} params={params}>
        <View style={styles.container}>
          <TouchableOpacity onPress={() => setCategoria('')}>
            <Text style={styles.backBtn}>← Volver a Categorías</Text>
          </TouchableOpacity>
          
          <Text style={styles.categoryTitle}>{categoria.toUpperCase()}</Text>
          <Text style={styles.subtitle}>Protocolo ACME - Seleccione acción:</Text>

          <View style={styles.acmeGrid}>
            {[
              { id: 'A', label: 'AGREGAR', color: '#4caf7d' },
              { id: 'C', label: 'CONSULTAR', color: '#3498db' },
              { id: 'M', label: 'MODIFICAR', color: '#f0b429' },
              { id: 'E', label: 'ELIMINAR', color: '#e05555' },
            ].map((btn) => (
              <TouchableOpacity 
                key={btn.id} 
                style={[styles.acmeBtn, { borderColor: btn.color }]} 
                onPress={() => setAccion(btn.id as any)}
              >
                <Text style={[styles.acmeBtnText, { color: btn.color }]}>{btn.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </HamburgerMaestro>
    );
  }

  // Renderiza el formulario final según Categoria + Acción
  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} params={params}>
      <ScrollView contentContainerStyle={styles.container}>
        <TouchableOpacity onPress={() => setAccion('')}>
          <Text style={styles.backBtn}>← Volver al Protocolo</Text>
        </TouchableOpacity>

        <Text style={styles.formTitle}>{accion === 'A' ? 'NUEVO' : accion === 'C' ? 'BUSCAR' : accion === 'M' ? 'EDITAR' : 'BORRAR'} {categoria.slice(0, -1).toUpperCase()}</Text>
        
        {categoria === 'Alumnos' && accion === 'M' ? (
          <View style={styles.formCard}>
            <Text style={styles.fotoSectionTitle}>📷 FOTO DE PERFIL</Text>
            <Text style={styles.fotoSectionSub}>Asignar o actualizar la foto de perfil de un alumno</Text>

            <Text style={styles.fotoLabel}>Número de Control</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. 24460001"
              placeholderTextColor="#444"
              value={noControlFoto}
              onChangeText={setNoControlFoto}
              keyboardType="numeric"
              autoCapitalize="none"
            />

            {fotoUri ? (
              <View style={styles.fotoPreviewWrap}>
                <Image source={{ uri: fotoUri }} style={styles.fotoPreview} />
                <Text style={styles.fotoPreviewLabel}>Vista previa</Text>
              </View>
            ) : (
              <View style={styles.fotoPlaceholder}>
                <Text style={styles.fotoPlaceholderIcon}>👤</Text>
                <Text style={styles.fotoPlaceholderText}>Sin foto seleccionada</Text>
              </View>
            )}

            <TouchableOpacity style={styles.fotoSelectBtn} onPress={seleccionarFoto}>
              <Text style={styles.fotoSelectBtnText}>
                {fotoUri ? '🔄 CAMBIAR FOTO' : '📂 SELECCIONAR FOTO'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.submitBtn, subiendoFoto && styles.submitBtnDisabled]}
              onPress={subirFoto}
              disabled={subiendoFoto}
            >
              {subiendoFoto
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.submitBtnText}>⬆ SUBIR FOTO AL SERVIDOR</Text>
              }
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.formCard}>
            {/* Aquí irán los inputs específicos según la combinación (Ej: Alumnos + A) */}
            <Text style={styles.placeholderText}>Formulario para {categoria} - Acción {accion}</Text>
            <TextInput style={styles.input} placeholder="Identificador / No. Control" placeholderTextColor="#444" />
            
            <TouchableOpacity 
              style={styles.submitBtn} 
              onPress={() => Alert.alert("Procesando", `Ejecutando acción ${accion} en ${categoria}`)}
            >
              <Text style={styles.submitBtnText}>EJECUTAR OPERACIÓN</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 25 },
  mainTitle: { color: '#9e2323', fontSize: 24, fontWeight: '900', letterSpacing: 2, marginBottom: 5 },
  categoryTitle: { color: '#fff', fontSize: 28, fontWeight: '900', fontStyle: 'italic', marginBottom: 5 },
  subtitle: { color: '#555', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 30 },
  menuCard: { 
    backgroundColor: '#0a0a0a', 
    borderWidth: 1, 
    borderColor: '#1a1a1a', 
    padding: 20, 
    borderRadius: 12, 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    marginBottom: 15 
  },
  menuCardText: { color: '#fff', fontWeight: '700', letterSpacing: 2 },
  menuCardArrow: { color: '#9e2323', fontWeight: '900' },
  backBtn: { color: '#9e2323', fontSize: 12, marginBottom: 20, fontWeight: 'bold' },
  acmeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 15 },
  acmeBtn: { width: '47%', paddingVertical: 30, borderWidth: 1, borderRadius: 12, alignItems: 'center' },
  acmeBtnText: { fontWeight: '900', fontSize: 12, letterSpacing: 1 },
  formTitle: { color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 20 },
  formCard: { backgroundColor: '#0a0a0a', padding: 20, borderRadius: 15, borderWidth: 1, borderColor: '#111' },
  placeholderText: { color: '#444', marginBottom: 20, textAlign: 'center' },
  input: { backgroundColor: '#000', color: '#fff', padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#222', marginBottom: 20 },
  submitBtn: { backgroundColor: '#9e2323', padding: 18, borderRadius: 8, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontWeight: '900', letterSpacing: 2 },
  submitBtnDisabled: { backgroundColor: '#5a1414', opacity: 0.7 },
  fotoSectionTitle: { color: '#fff', fontSize: 16, fontWeight: '900', letterSpacing: 2, marginBottom: 4 },
  fotoSectionSub: { color: '#555', fontSize: 10, letterSpacing: 1, marginBottom: 20 },
  fotoLabel: { color: '#888', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 },
  fotoPreviewWrap: { alignItems: 'center', marginBottom: 16 },
  fotoPreview: { width: 130, height: 130, borderRadius: 65, borderWidth: 3, borderColor: '#9e2323' },
  fotoPreviewLabel: { color: '#555', fontSize: 10, marginTop: 8, letterSpacing: 1 },
  fotoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 130,
    borderRadius: 65,
    borderWidth: 2,
    borderColor: '#222',
    borderStyle: 'dashed',
    marginBottom: 16,
  },
  fotoPlaceholderIcon: { fontSize: 40, marginBottom: 6 },
  fotoPlaceholderText: { color: '#333', fontSize: 10, letterSpacing: 1 },
  fotoSelectBtn: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#9e2323',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 14,
  },
  fotoSelectBtnText: { color: '#9e2323', fontWeight: '800', fontSize: 12, letterSpacing: 1 },
});