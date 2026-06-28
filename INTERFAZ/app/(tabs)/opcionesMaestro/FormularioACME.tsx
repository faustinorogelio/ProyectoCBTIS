import React, { useState, useEffect } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, ActivityIndicator, 
  Alert, StyleSheet, ScrollView, useColorScheme, Image, Switch, 
  Modal, FlatList 
} from 'react-native';
import { Categoria, Accion } from './types';
import * as ImagePicker from 'expo-image-picker'; 

const API_BASE = 'https://proyectocbtis-production.up.railway.app';

// --- CONFIGURACIÓN DE TEMAS ---
const themes = {
  light: {
    bg:               '#FDFCFB',
    card:             '#FFFFFF',
    cardBorder:       '#E8E4E0',
    accent:           '#69152B', // Color vino de tu paleta
    text:             '#2D2D2D',
    textMuted:        '#6B6B6B',
    inputBg:          '#F9F7F5',
    inputBorder:      '#E8E4E0',
    inputText:        '#2D2D2D',
    readOnlyBg:       '#F0EDEB',
  },
  dark: {
    bg:               '#000000',
    card:             '#0a0a0a',
    cardBorder:       '#111',
    accent:           '#9e2323', // Rojo original
    text:             '#ffffff',
    textMuted:        '#888',
    inputBg:          '#000',
    inputBorder:      '#222',
    inputText:        '#fff',
    readOnlyBg:       '#151515',
  }
};

interface Props {
  categoria: Categoria;
  accion: Accion;
}

export const FormularioACME = ({ categoria, accion }: Props) => {
  const colorScheme = useColorScheme();
  const colors = themes[colorScheme === 'dark' ? 'dark' : 'light'];
  
  const [busqueda, setBusqueda] = useState('');
  const [encontrado, setEncontrado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [formData, setFormData] = useState<any>({});
  const [fotoUri, setFotoUri] = useState<string | null>(null);

  // 🏷️ ESTADOS PARA EL SELECTOR DE GRUPOS
  const [grupos, setGrupos] = useState<{ id_grupo: number; grupo: string }[]>([]);
  const [modalGruposVisible, setModalGruposVisible] = useState(false);

  useEffect(() => {
    setEncontrado(accion === 'A');
    setFormData({});
    setBusqueda('');
    setFotoUri(null);
  }, [categoria, accion]);

  // 🔄 CARGAR GRUPOS DESDE EL ENDPOINT HÍBRIDO CON UN GET
  useEffect(() => {
    const cargarGrupos = async () => {
      try {
        const resp = await fetch(`${API_BASE}/api/admin/alumnos`, { method: 'GET' });
        const data = await resp.json();
        if (Array.isArray(data)) {
          setGrupos(data);
        }
      } catch (e) {
        console.log("Error al cargar grupos:", e);
      }
    };
    cargarGrupos();
  }, []);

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
      if (fotoUri.startsWith('data:') || fotoUri.startsWith('blob:') || fotoUri.startsWith('http')) {
        const response = await fetch(fotoUri);
        const blob = await response.blob();
        formDataFoto.append('foto', blob, `perfil_${noControl}.jpg`);
      } else {
        formDataFoto.append('foto', {
          uri: fotoUri,
          name: `perfil_${noControl}.jpg`,
          type: 'image/jpeg',
        } as any);
      }

      const res = await fetch(`${API_BASE}/api/upload_foto/${noControl}`, {
        method: 'POST',
        body: formDataFoto,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.mensaje);
    } catch (e) {
      console.error("Error al subir foto:", e);
      throw e;
    }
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
    setCargando(true);
    const esAlta = accion === 'A';
    const cat = categoria.toLowerCase();
    const idOriginal = busqueda.trim();
    const url = esAlta ? `${API_BASE}/api/admin/${cat}` : `${API_BASE}/api/admin/${cat}/${idOriginal}`;

    try {
      const res = await fetch(url, {
        method: esAlta ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (res.ok) {
        if (cat === 'alumnos' && fotoUri && !fotoUri.startsWith('http')) {
          await subirFoto(formData.no_control);
        }
        Alert.alert('✅ Éxito', 'Operación realizada correctamente');
        if (esAlta) { setFormData({}); setFotoUri(null); }
      } else {
        Alert.alert('Error', data.mensaje);
      }
    } catch (e) { Alert.alert('Error', 'Fallo de conexión'); }
    finally { setCargando(false); }
  };

  const renderCampos = () => {
    const updateField = (key: string, val: any) => setFormData({ ...formData, [key]: val });
    const isReadOnly = accion === 'E';

    // ────────────────────────────────────────────────────────
    // SECCIÓN: ALUMNOS
    // ────────────────────────────────────────────────────────
    if (categoria.toLowerCase() === 'alumnos') {
      const grupoSeleccionado = grupos.find(g => g.id_grupo === formData.id_grupo);

      return (
        <View>
          <View style={styles.fotoContainer}>
            <TouchableOpacity 
              style={[styles.fotoCircle, { borderColor: colors.accent, backgroundColor: colors.inputBg }]} 
              onPress={seleccionarFoto}
              disabled={isReadOnly}
            >
              {fotoUri ? (
                <Image source={{ uri: fotoUri }} style={styles.fotoImage} />
              ) : (
                <Text style={[styles.fotoText, { color: colors.accent }]}>📷{'\n'}FOTO</Text>
              )}
            </TouchableOpacity>
            <Text style={[styles.label, { color: colors.textMuted, marginTop: 10 }]}>
              {isReadOnly ? 'VISTA DE PERFIL' : 'TOCA PARA SELECCIONAR'}
            </Text>
          </View>

          <InputField colors={colors} label="NÚMERO DE CONTROL" value={formData.no_control} onChange={(v: string) => updateField('no_control', v)} editable={!isReadOnly} />
          <InputField colors={colors} label="NOMBRE" value={formData.nombre} onChange={(v: string) => updateField('nombre', v)} editable={!isReadOnly} />
          <InputField colors={colors} label="APELLIDO PATERNO" value={formData.ap_paterno} onChange={(v: string) => updateField('ap_paterno', v)} editable={!isReadOnly} />
          <InputField colors={colors} label="APELLIDO MATERNO" value={formData.ap_materno} onChange={(v: string) => updateField('ap_materno', v)} editable={!isReadOnly} />
          
          {/* 🏷️ BOTÓN SELECTOR DE GRUPOS */}
          <View style={{ marginBottom: 15 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>GRUPO</Text>
            <TouchableOpacity
              style={[
                styles.input,
                { 
                  backgroundColor: isReadOnly ? colors.readOnlyBg : colors.inputBg,
                  borderColor: colors.inputBorder,
                  justifyContent: 'center',
                  minHeight: 48
                }
              ]}
              onPress={() => setModalGruposVisible(true)}
              disabled={isReadOnly}
            >
              <Text style={{ color: grupoSeleccionado ? colors.text : colors.textMuted }}>
                {grupoSeleccionado ? grupoSeleccionado.grupo : "SELECCIONA UN GRUPO..."}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 🪟 MODAL DE SELECCIÓN PARA ALUMNOS */}
          <Modal visible={modalGruposVisible} animationType="fade" transparent={true}>
            <View style={styles.modalOverlay}>
              <View style={[styles.modalContent, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>SELECCIONA EL GRUPO</Text>
                
                <FlatList
                  data={grupos}
                  keyExtractor={(item) => item.id_grupo.toString()}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[styles.modalItem, { borderBottomColor: colors.inputBorder }]}
                      onPress={() => {
                        updateField('id_grupo', item.id_grupo);
                        setModalGruposVisible(false);
                      }}
                    >
                      <Text style={{ color: colors.text, fontWeight: '600' }}>{item.grupo}</Text>
                    </TouchableOpacity>
                  )}
                />

                <TouchableOpacity 
                  style={[styles.submitBtn, { marginTop: 15, backgroundColor: colors.accent }]}
                  onPress={() => setModalGruposVisible(false)}
                >
                  <Text style={styles.submitBtnText}>CANCELAR</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        </View>
      );
    }

    // ────────────────────────────────────────────────────────
    // SECCIÓN: MAESTROS (CON AP_MATERNO Y SIN CONTRASEÑA)
    // ────────────────────────────────────────────────────────
    if (categoria.toLowerCase() === 'maestros') {
      return (
        <View>
          <InputField colors={colors} label="NÚMERO DE MAESTRO" value={formData.no_maestro} onChange={(v: string) => updateField('no_maestro', v)} editable={!isReadOnly} />
          <InputField colors={colors} label="NOMBRE" value={formData.nombre} onChange={(v: string) => updateField('nombre', v)} editable={!isReadOnly} />
          <InputField colors={colors} label="APELLIDO PATERNO" value={formData.ap_paterno} onChange={(v: string) => updateField('ap_paterno', v)} editable={!isReadOnly} />
          <InputField colors={colors} label="APELLIDO MATERNO" value={formData.ap_materno} onChange={(v: string) => updateField('ap_materno', v)} editable={!isReadOnly} />
          
          <View style={[styles.checkboxContainer, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
            <View>
              <Text style={[styles.label, { color: colors.textMuted }]}>PERMISOS DE ADMINISTRADOR</Text>
              <Text style={{ color: colors.text, fontSize: 10 }}>{formData.esAdmin ? 'TIENE ACCESO TOTAL' : 'ACCESO LIMITADO'}</Text>
            </View>
            <Switch
              trackColor={{ false: colors.readOnlyBg, true: colors.accent }}
              thumbColor={formData.esAdmin ? '#fff' : colors.textMuted}
              onValueChange={(value) => updateField('esAdmin', value ? 1 : 0)}
              value={!!formData.esAdmin}
              disabled={isReadOnly}
            />
          </View>
        </View>
      );
    }

    // ────────────────────────────────────────────────────────
    // SECCIÓN: GRUPOS (CON MULTI-SELECTOR DINÁMICO EN MODIFICAR)
    // ────────────────────────────────────────────────────────
    if (categoria.toLowerCase() === 'grupos') {
      // Si estamos modificando (accion === 'M'), usamos el selector en lugar del input directo
      if (accion === 'M') {
        const grupoSeleccionado = grupos.find(g => g.id_grupo === formData.id_grupo);

        return (
          <View>
            <View style={{ marginBottom: 15 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>SELECCIONA EL GRUPO A MODIFICAR</Text>
              <TouchableOpacity
                style={[
                  styles.input,
                  { 
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    justifyContent: 'center',
                    minHeight: 48
                  }
                ]}
                onPress={() => setModalGruposVisible(true)}
              >
                <Text style={{ color: grupoSeleccionado ? colors.text : colors.textMuted }}>
                  {grupoSeleccionado ? grupoSeleccionado.grupo : "ELIGE UN GRUPO..."}
                </Text>
              </TouchableOpacity>
            </View>

            <InputField colors={colors} label="NOMBRE DEL GRUPO" value={formData.grupo} onChange={(v: string) => updateField('grupo', v)} editable={!isReadOnly} />
            <InputField colors={colors} label="AULA" value={formData.aula} onChange={(v: string) => updateField('aula', v)} editable={!isReadOnly} />
            <InputField colors={colors} label="ESPECIALIDAD" value={formData.especialidad} onChange={(v: string) => updateField('especialidad', v)} editable={!isReadOnly} />

            {/* 🪟 MODAL REUTILIZADO PARA GRUPOS */}
            <Modal visible={modalGruposVisible} animationType="fade" transparent={true}>
              <View style={styles.modalOverlay}>
                <View style={[styles.modalContent, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>SELECCIONA EL GRUPO</Text>
                  
                  <FlatList
                    data={grupos}
                    keyExtractor={(item) => item.id_grupo.toString()}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={[styles.modalItem, { borderBottomColor: colors.inputBorder }]}
                        onPress={async () => {
                          setModalGruposVisible(false);
                          setCargando(true);
                          try {
                            // Al seleccionar del modal, mandamos traer de forma transparente los datos de ese grupo específico
                            const res = await fetch(`${API_BASE}/api/admin/grupos/${item.id_grupo}`);
                            const data = await res.json();
                            if (res.ok) {
                              setFormData(data.datos || data);
                            } else {
                              Alert.alert('Error', data.mensaje);
                            }
                          } catch (e) {
                            Alert.alert('Error', 'Fallo de red al obtener detalles del grupo');
                          } finally {
                            setCargando(false);
                          }
                        }}
                      >
                        <Text style={{ color: colors.text, fontWeight: '600' }}>{item.grupo}</Text>
                      </TouchableOpacity>
                    )}
                  />

                  <TouchableOpacity 
                    style={[styles.submitBtn, { marginTop: 15, backgroundColor: colors.accent }]}
                    onPress={() => setModalGruposVisible(false)}
                  >
                    <Text style={styles.submitBtnText}>CANCELAR</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>
          </View>
        );
      }

      // Vista por defecto para Agregar ('A') o Eliminar ('E') grupos
      return (
        <View>
          <InputField colors={colors} label="NOMBRE DEL GRUPO" value={formData.grupo} onChange={(v: string) => updateField('grupo', v)} editable={!isReadOnly} />
          <InputField colors={colors} label="AULA" value={formData.aula} onChange={(v: string) => updateField('aula', v)} editable={!isReadOnly} />
          <InputField colors={colors} label="ESPECIALIDAD" value={formData.especialidad} onChange={(v: string) => updateField('especialidad', v)} editable={!isReadOnly} />
        </View>
      );
    }
  };

  if (!encontrado && (accion === 'M' || accion === 'C' || accion === 'E')) {
    return (
      <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={[styles.label, { color: colors.textMuted }]}>BUSCAR {categoria.toUpperCase()}</Text>
        <TextInput 
          style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.inputBorder }]} 
          value={busqueda} 
          onChangeText={setBusqueda} 
          placeholder="ID..." 
          placeholderTextColor={colors.textMuted} 
        />
        <TouchableOpacity style={[styles.submitBtn, { backgroundColor: colors.accent }]} onPress={buscarRegistro}>
           <Text style={styles.submitBtnText}>BUSCAR</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      <Text style={[styles.sectionTitle, { color: colors.accent }]}>
        {accion === 'A' ? 'AGREGAR' : 'MODIFICAR'} {categoria.toUpperCase()}
      </Text>
      {renderCampos()}
      <TouchableOpacity 
        style={[styles.submitBtn, { marginTop: 20, backgroundColor: colors.accent }]} 
        onPress={handleEjecutar} 
        disabled={cargando}
      >
        {cargando ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>CONFIRMAR</Text>}
      </TouchableOpacity>
      <View style={{ height: 50 }} />
    </ScrollView>
  );
};

// --- COMPONENTE INPUT DINÁMICO ---
const InputField = ({ label, value, onChange, secureTextEntry, keyboardType, editable = true, colors }: any) => (
  <View style={{ marginBottom: 15 }}>
    <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
    <TextInput 
      style={[
        styles.input, 
        { 
          backgroundColor: editable ? colors.inputBg : colors.readOnlyBg, 
          color: editable ? colors.text : colors.textMuted, 
          borderColor: colors.inputBorder 
        }
      ]} 
      value={value ?? ''} 
      onChangeText={onChange} 
      placeholderTextColor={colors.textMuted}
      secureTextEntry={secureTextEntry}
      keyboardType={keyboardType || "default"}
      editable={editable}
    />
  </View>
);

const styles = StyleSheet.create({
  formCard: { padding: 20, borderRadius: 15, borderWidth: 1 },
  label: { fontSize: 10, marginBottom: 5, letterSpacing: 1, fontWeight: 'bold' },
  sectionTitle: { fontSize: 14, fontWeight: '900', marginBottom: 20, letterSpacing: 1 },
  input: { padding: 12, borderRadius: 8, borderWidth: 1 },
  submitBtn: { padding: 18, borderRadius: 8, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontWeight: '900', letterSpacing: 2 },
  checkboxContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 10,
    marginBottom: 15
  },
  fotoContainer: { alignItems: 'center', marginBottom: 20 },
  fotoCircle: { width: 100, height: 100, borderRadius: 50, borderWidth: 2, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  fotoImage: { width: '100%', height: '100%' },
  fotoText: { fontSize: 10, textAlign: 'center', fontWeight: 'bold' },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', maxHeight: '60%', borderRadius: 12, borderWidth: 1, padding: 20 },
  modalTitle: { fontSize: 12, fontWeight: '900', letterSpacing: 1, marginBottom: 15, textAlign: 'center' },
  modalItem: { paddingVertical: 14, alignItems: 'center', borderBottomWidth: 1 }
});