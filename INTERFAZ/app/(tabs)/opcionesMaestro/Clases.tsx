import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator,
  TouchableOpacity, Modal, TextInput, Alert,
  KeyboardAvoidingView, Platform, useColorScheme,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

const light = {
  bg: '#FDFCFB', card: '#FFFFFF', cardBorder: '#E8E4E0',
  accent: '#69152B', text: '#2D2D2D', textMuted: '#6B6B6B',
  inputBg: '#F0EDEB', divider: '#E8E4E0',
};
const dark = {
  bg: '#0a0a0a', card: '#111', cardBorder: '#222',
  accent: '#9e2323', text: '#FFFFFF', textMuted: '#555',
  inputBg: '#1a1a1a', divider: '#222',
};

const API_URL = 'https://proyectocbtis-production.up.railway.app';
const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'];

interface Sesion {
  dia:    string;
  inicio: string;
  fin:    string;
}

interface ClaseItem {
  clase_id:    number;
  materia:     string;
  grupo:       string;
  total_horas: number;
  sesiones:    Sesion[];
}

export default function Clases() {
  const colorScheme = useColorScheme();
  const C = colorScheme === 'dark' ? dark : light;

  const params = useLocalSearchParams();
  const rawEmpleado = params.numEmpleado ?? params.id_empleado ?? params.id ?? '';
  const numEmpleado = Array.isArray(rawEmpleado) ? rawEmpleado[0] : String(rawEmpleado);
  const n  = Array.isArray(params.nombre)   ? params.nombre[0]   : String(params.nombre   ?? '');
  const ap = Array.isArray(params.apellido) ? params.apellido[0] : String(params.apellido ?? '');
  const materiaParam = Array.isArray(params.materia) ? params.materia[0] : String(params.materia ?? '');

  const [clases,       setClases]       = useState<ClaseItem[]>([]);
  const [cargando,     setCargando]     = useState(true);
  const [claseEditar,  setClaseEditar]  = useState<ClaseItem | null>(null);
  const [editSesiones, setEditSesiones] = useState<Sesion[]>([]);
  const [editTotalHoras, setEditTotalHoras] = useState('');
  const [guardando,    setGuardando]    = useState(false);

  const cargarClases = async () => {
    setCargando(true);
    try {
      const res  = await fetch(`${API_URL}/api/maestro/horario/${numEmpleado}`);
      const data = await res.json();
      setClases(data);
    } catch {
      Alert.alert('Error', 'No se pudo conectar al servidor.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargarClases(); }, []);

  const abrirEditor = (clase: ClaseItem) => {
    setClaseEditar(clase);
    setEditSesiones(clase.sesiones.length > 0 ? [...clase.sesiones] : []);
    setEditTotalHoras(clase.total_horas ? String(clase.total_horas) : '');
  };

  // Agregar o quitar un día
  const toggleDia = (dia: string) => {
    const existe = editSesiones.find(s => s.dia === dia);
    if (existe) {
      setEditSesiones(prev => prev.filter(s => s.dia !== dia));
    } else {
      // Insertar en orden correcto
      const nueva: Sesion = { dia, inicio: '07:00', fin: '08:00' };
      const orden = DIAS_SEMANA;
      setEditSesiones(prev => {
        const nueva_lista = [...prev, nueva];
        return nueva_lista.sort((a, b) => orden.indexOf(a.dia) - orden.indexOf(b.dia));
      });
    }
  };

  const actualizarSesion = (dia: string, campo: 'inicio' | 'fin', valor: string) => {
    setEditSesiones(prev => prev.map(s => s.dia === dia ? { ...s, [campo]: valor } : s));
  };

  const guardarCambios = async () => {
    if (!claseEditar) return;
    if (editSesiones.length === 0) {
      Alert.alert('Error', 'Selecciona al menos un día.');
      return;
    }
    setGuardando(true);
    try {
      const res = await fetch(`${API_URL}/api/maestro/horario/${numEmpleado}/${claseEditar.clase_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sesiones:    editSesiones,
          total_horas: parseInt(editTotalHoras) || 0,
        }),
      });
      if (!res.ok) throw new Error();
      setClases(prev => prev.map(c =>
        c.clase_id === claseEditar.clase_id
          ? { ...c, sesiones: editSesiones, total_horas: parseInt(editTotalHoras) || 0 }
          : c
      ));
      setClaseEditar(null);
      Alert.alert('✅ Listo', 'Horario actualizado');
    } catch {
      Alert.alert('Error', 'No se pudo guardar.');
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materiaParam} params={params}>
      <View style={[styles.centrado, { backgroundColor: C.bg }]}>
        <ActivityIndicator size="large" color={C.accent} />
      </View>
    </HamburgerMaestro>
  );

  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materiaParam} params={params}>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>
        <Text style={[styles.title, { color: C.accent }]}>Mis Clases</Text>
        <Text style={[styles.subtitle, { color: C.textMuted }]}>{clases.length} clases asignadas</Text>

        {clases.map((item) => (
          <View key={item.clase_id} style={[styles.card, { backgroundColor: C.card, borderColor: C.cardBorder, borderLeftColor: C.accent }]}>
            <View style={styles.cardTop}>
              <Text style={[styles.grupo, { color: C.text }]}>{item.grupo}</Text>
              <Text style={[styles.claseId, { color: C.textMuted }]}>#{item.clase_id}</Text>
            </View>
            <Text style={[styles.materia, { color: C.accent }]}>{item.materia}</Text>
            <View style={[styles.divider, { backgroundColor: C.divider }]} />

            {/* Sesiones por día */}
            {item.sesiones.length === 0 ? (
              <Text style={{ color: C.textMuted, fontSize: 12 }}>Sin horario configurado</Text>
            ) : (
              item.sesiones.map(s => (
                <View key={s.dia} style={styles.sesionRow}>
                  <Text style={[styles.sesionDia, { color: C.accent }]}>{s.dia}</Text>
                  <Text style={[styles.sesionHora, { color: C.text }]}>{s.inicio} – {s.fin}</Text>
                </View>
              ))
            )}

            {item.total_horas > 0 && (
              <Text style={[styles.horasText, { color: C.textMuted }]}>
                📊 {item.total_horas}h totales · mín. {Math.ceil(item.total_horas * 0.8)}h (80%)
              </Text>
            )}

            <TouchableOpacity style={[styles.btnEditar, { borderColor: C.accent }]} onPress={() => abrirEditor(item)}>
              <Text style={{ color: C.accent, fontWeight: '700' }}>✏️ Editar horario</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      {/* ── MODAL ── */}
      <Modal visible={claseEditar !== null} transparent animationType="fade">
        <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalBox, { backgroundColor: C.card, borderTopColor: C.accent }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalTitle, { color: C.text }]}>Editar horario</Text>
              <Text style={[styles.modalSub, { color: C.textMuted }]}>{claseEditar?.materia}</Text>

              {/* Selección de días */}
              <Text style={styles.label}>Días</Text>
              <View style={styles.diasRow}>
                {DIAS_SEMANA.map(dia => {
                  const activo = editSesiones.some(s => s.dia === dia);
                  return (
                    <TouchableOpacity
                      key={dia}
                      style={[styles.diaBtn, { borderColor: C.cardBorder }, activo && { backgroundColor: C.accent, borderColor: C.accent }]}
                      onPress={() => toggleDia(dia)}
                    >
                      <Text style={{ color: activo ? '#fff' : C.textMuted, fontWeight: '600' }}>{dia}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Horario por día */}
              {editSesiones.length > 0 && (
                <>
                  <Text style={[styles.label, { marginTop: 16 }]}>Horario por día</Text>
                  {editSesiones.map(s => (
                    <View key={s.dia} style={styles.sesionEditar}>
                      <Text style={[styles.sesionDiaLabel, { color: C.accent }]}>{s.dia}</Text>
                      <TextInput
                        style={[styles.timeInput, { backgroundColor: C.inputBg, color: C.text, borderColor: C.cardBorder }]}
                        value={s.inicio}
                        onChangeText={v => actualizarSesion(s.dia, 'inicio', v)}
                        placeholder="07:00"
                        placeholderTextColor={C.textMuted}
                      />
                      <Text style={{ color: C.textMuted, marginHorizontal: 6 }}>→</Text>
                      <TextInput
                        style={[styles.timeInput, { backgroundColor: C.inputBg, color: C.text, borderColor: C.cardBorder }]}
                        value={s.fin}
                        onChangeText={v => actualizarSesion(s.dia, 'fin', v)}
                        placeholder="08:00"
                        placeholderTextColor={C.textMuted}
                      />
                    </View>
                  ))}
                </>
              )}

              {/* Total horas */}
              <Text style={[styles.label, { marginTop: 16 }]}>Total de horas del semestre</Text>
              <TextInput
                style={[styles.inputFull, { backgroundColor: C.inputBg, color: C.text, borderColor: C.cardBorder, marginBottom: 20 }]}
                value={editTotalHoras}
                onChangeText={setEditTotalHoras}
                placeholder="ej. 50"
                placeholderTextColor={C.textMuted}
                keyboardType="numeric"
                maxLength={4}
              />

              <View style={styles.modalBtns}>
                <TouchableOpacity onPress={() => setClaseEditar(null)} style={styles.btnCancelar}>
                  <Text style={{ color: C.textMuted }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={guardarCambios} style={[styles.btnGuardar, { backgroundColor: C.accent }]} disabled={guardando}>
                  {guardando ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '700' }}>Guardar</Text>}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  container:      { flexGrow: 0, padding: 20, paddingBottom: 60 },
  centrado:       { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title:          { fontSize: 24, fontWeight: '800', marginBottom: 4 },
  subtitle:       { fontSize: 14, marginBottom: 20 },
  card:           { borderRadius: 12, padding: 16, marginBottom: 15, borderLeftWidth: 4, borderWidth: 1 },
  cardTop:        { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  grupo:          { fontSize: 18, fontWeight: '800' },
  claseId:        { fontSize: 12 },
  materia:        { fontSize: 15, fontWeight: '600', marginBottom: 12, textTransform: 'uppercase' },
  divider:        { height: 1, marginBottom: 12 },
  sesionRow:      { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  sesionDia:      { width: 36, fontSize: 12, fontWeight: '700' },
  sesionHora:     { fontSize: 13 },
  horasText:      { fontSize: 11, marginTop: 10 },
  btnEditar:      { marginTop: 14, padding: 10, borderRadius: 8, borderWidth: 1, alignItems: 'center' },
  overlay:        { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  modalBox:       { borderRadius: 16, padding: 25, borderTopWidth: 5, maxHeight: '90%' },
  modalTitle:     { fontSize: 20, fontWeight: '800', marginBottom: 5 },
  modalSub:       { fontSize: 14, marginBottom: 20 },
  label:          { fontSize: 12, fontWeight: '700', marginBottom: 8, color: '#888' },
  diasRow:        { flexDirection: 'row', gap: 8, marginBottom: 4 },
  diaBtn:         { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1 },
  sesionEditar:   { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  sesionDiaLabel: { width: 36, fontSize: 13, fontWeight: '700' },
  timeInput:      { flex: 1, borderRadius: 8, padding: 10, borderWidth: 1, fontSize: 14, textAlign: 'center' },
  inputFull:      { borderRadius: 8, padding: 12, borderWidth: 1 },
  modalBtns:      { flexDirection: 'row', justifyContent: 'flex-end', gap: 15 },
  btnCancelar:    { padding: 12 },
  btnGuardar:     { paddingVertical: 12, paddingHorizontal: 25, borderRadius: 8 },
});
