import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Linking,
  useColorScheme,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

// --- PALETA DE COLORES INSTITUCIONAL ---
const light = {
  bg: '#FDFCFB',
  card: '#FFFFFF',
  cardBorder: '#E8E4E0',
  accent: '#69152B',
  text: '#2D2D2D',
  textMuted: '#6B6B6B',
  inputBg: '#F0EDEB',
  divider: '#E8E4E0',
};

const dark = {
  bg: '#0a0a0a',
  card: '#111',
  cardBorder: '#222',
  accent: '#9e2323', // Mantenemos el rojo vivo para modo oscuro según el original
  text: '#FFFFFF',
  textMuted: '#555',
  inputBg: '#1a1a1a',
  divider: '#222',
};

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://proyectocbtis-production.up.railway.app';

interface ClaseItem {
  clase_id: number;
  materia:  string;
  grupo:    string;
  horario:  string;
  dias:     string;
  total_horas: number;
}

export default function Clases() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const theme = isDark ? dark : light;

  const params = useLocalSearchParams();
  const rawEmpleado = params.numEmpleado ?? params.id_empleado ?? params.id ?? '';
  const numEmpleado = Array.isArray(rawEmpleado) ? rawEmpleado[0] : String(rawEmpleado);
  const n = Array.isArray(params.nombre) ? params.nombre[0] : String(params.nombre ?? '');
  const ap = Array.isArray(params.apellido) ? params.apellido[0] : String(params.apellido ?? '');
  const materiaParam = Array.isArray(params.materia) ? params.materia[0] : String(params.materia ?? '');

  const [clases, setClases] = useState<ClaseItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claseEditar, setClaseEditar] = useState<ClaseItem | null>(null);
  const [editHoraInicio, setEditHoraInicio] = useState('');
  const [editHoraFin,    setEditHoraFin]    = useState('');
  const [editDias,       setEditDias]       = useState<string[]>([]);
  const [editTotalHoras, setEditTotalHoras] = useState('');
  const [guardando,      setGuardando]      = useState(false);

  const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'];

  const cargarClases = async () => {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await fetch(`${API_URL}/api/maestro/horario/${numEmpleado}`);
      if (!respuesta.ok) throw new Error('Error al obtener clases');
      const datos = await respuesta.json();
      setClases(datos);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargarClases(); }, []);

  const abrirEditor = (clase: ClaseItem) => {
    setClaseEditar(clase);
    const partes = clase.horario.replace('–', '-').split('-');
    setEditHoraInicio(partes[0]?.trim() ?? '');
    setEditHoraFin(partes[1]?.trim() ?? '');
    const diasArr = clase.dias.split('-').map(d => d.trim()).filter(Boolean);
    setEditDias(diasArr);
    setEditTotalHoras(clase.total_horas ? String(clase.total_horas) : '');
  };

  const guardarCambios = async () => {
    if (!claseEditar) return;
    const horarioFinal = `${editHoraInicio.trim()}-${editHoraFin.trim()}`;
    const diasFinal = editDias.join('-');

    setGuardando(true);
    try {
      const respuesta = await fetch(`${API_URL}/api/maestro/horario/${numEmpleado}/${claseEditar.clase_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ horario: horarioFinal, dias: diasFinal, total_horas: parseInt(editTotalHoras) || 0 }),
      });
      if (!respuesta.ok) throw new Error('Error al guardar');
      setClases(prev => prev.map(c => c.clase_id === claseEditar.clase_id ? { ...c, horario: horarioFinal, dias: diasFinal, total_horas: parseInt(editTotalHoras) || 0 } : c));
      setClaseEditar(null);
      Alert.alert('Éxito', 'Horario actualizado');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setGuardando(false);
    }
  };

  // --- Renderizado de estados ---
  if (cargando) {
    return (
      <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materiaParam} params={params}>
        <View style={[styles.centrado, { backgroundColor: theme.bg }]}>
          <ActivityIndicator size="large" color={theme.accent} />
          <Text style={{ color: theme.textMuted, marginTop: 10 }}>Cargando clases...</Text>
        </View>
      </HamburgerMaestro>
    );
  }

  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materiaParam} params={params}>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.bg }]}>
        <Text style={[styles.title, { color: theme.accent }]}>Mis Clases</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>{clases.length} clases asignadas</Text>

        {clases.map((item) => (
          <View key={item.clase_id} style={[styles.classCard, { backgroundColor: theme.card, borderLeftColor: theme.accent, borderColor: theme.cardBorder, borderLeftWidth: 4, borderWidth: 1 }]}>
            <View style={styles.classCardTop}>
              <Text style={[styles.classGroup, { color: theme.text }]}>{item.grupo}</Text>
              <Text style={[styles.claseId, { color: theme.textMuted }]}>#{item.clase_id}</Text>
            </View>
            <Text style={[styles.classMateria, { color: theme.accent }]}>{item.materia}</Text>
            <View style={[styles.divider, { backgroundColor: theme.divider }]} />
            <View style={styles.infoRow}><Text style={{ color: theme.textMuted }}>📅 Días</Text><Text style={{ color: theme.text }}>{item.dias}</Text></View>
            <View style={styles.infoRow}><Text style={{ color: theme.textMuted }}>🕐 Horario</Text><Text style={{ color: theme.text }}>{item.horario}</Text></View>
            {item.total_horas > 0 && (
              <View style={styles.infoRow}>
                <Text style={{ color: theme.textMuted }}>📊 Total horas</Text>
                <Text style={{ color: theme.text }}>{item.total_horas}h (mín. {Math.ceil(item.total_horas * 0.8)}h)</Text>
              </View>
            )}

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 15 }}>
              <TouchableOpacity
                style={[styles.btnEditar, { borderColor: theme.accent, flex: 1 }]}
                onPress={() => abrirEditor(item)}
              >
                <Text style={{ color: theme.accent, fontWeight: '700' }}>✏️ Editar horario</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnEditar, { borderColor: theme.textMuted, flex: 1 }]}
                onPress={() => Linking.openURL(`${API_URL}/api/maestro/exportar_asistencias/${item.clase_id}`)}
              >
                <Text style={{ color: theme.textMuted, fontWeight: '700' }}>📥 Exportar Excel</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Modal de Edición */}
      <Modal visible={claseEditar !== null} transparent animationType="fade">
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalBox, { backgroundColor: theme.card, borderTopColor: theme.accent }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Editar horario</Text>
            <Text style={[styles.modalSubtitle, { color: theme.textMuted }]}>{claseEditar?.materia}</Text>

            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 15 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Inicio</Text>
                <TextInput style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder }]} value={editHoraInicio} onChangeText={setEditHoraInicio} placeholder="07:00" placeholderTextColor={theme.textMuted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Fin</Text>
                <TextInput style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder }]} value={editHoraFin} onChangeText={setEditHoraFin} placeholder="09:00" placeholderTextColor={theme.textMuted} />
              </View>
            </View>

            <Text style={styles.inputLabel}>Días</Text>
            <View style={styles.diasRow}>
              {DIAS_SEMANA.map(dia => (
                <TouchableOpacity key={dia} style={[styles.diaBtn, { borderColor: theme.cardBorder }, editDias.includes(dia) && { backgroundColor: theme.accent, borderColor: theme.accent }]} onPress={() => setEditDias(prev => prev.includes(dia) ? prev.filter(d => d !== dia) : [...prev, dia])}>
                  <Text style={{ color: editDias.includes(dia) ? '#fff' : theme.textMuted }}>{dia}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>Total de horas del semestre</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder, marginBottom: 20 }]}
              value={editTotalHoras}
              onChangeText={setEditTotalHoras}
              placeholder="ej. 50"
              placeholderTextColor={theme.textMuted}
              keyboardType="numeric"
              maxLength={4}
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity onPress={() => setClaseEditar(null)} style={styles.btnCancelar}><Text style={{ color: theme.textMuted }}>Cancelar</Text></TouchableOpacity>
              <TouchableOpacity onPress={guardarCambios} style={[styles.btnGuardar, { backgroundColor: theme.accent }]} disabled={guardando}>
                {guardando ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '700' }}>Guardar</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, paddingBottom: 60 },
  centrado: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: '800', marginBottom: 4 },
  subtitle: { fontSize: 14, marginBottom: 20 },
  classCard: { borderRadius: 12, padding: 16, marginBottom: 15, elevation: 2 },
  classCardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  classGroup: { fontSize: 18, fontWeight: '800' },
  claseId: { fontSize: 12 },
  classMateria: { fontSize: 15, fontWeight: '600', marginBottom: 12, textTransform: 'uppercase' },
  divider: { height: 1, marginBottom: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  btnEditar: { marginTop: 15, padding: 10, borderRadius: 8, borderWidth: 1, alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  modalBox: { borderRadius: 16, padding: 25, borderTopWidth: 5 },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 5 },
  modalSubtitle: { fontSize: 14, marginBottom: 20 },
  inputLabel: { fontSize: 12, fontWeight: '700', marginBottom: 5, color: '#888' },
  input: { borderRadius: 8, padding: 12, borderWidth: 1 },
  diasRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  diaBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1 },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 15 },
  btnCancelar: { padding: 12 },
  btnGuardar: { paddingVertical: 12, paddingHorizontal: 25, borderRadius: 8 },
});