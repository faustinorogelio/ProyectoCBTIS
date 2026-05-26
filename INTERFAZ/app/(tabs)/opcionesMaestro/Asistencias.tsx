// ============================================================
// opcionesMaestro/Asistencias.tsx — MODO DUAL (LIGHT/DARK)
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  ActivityIndicator, TouchableOpacity, Alert, Linking,
  useColorScheme, Modal,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

const API = 'https://proyectocbtis-production.up.railway.app';

const light = {
  bg:          '#FDFCFB', card: '#FFFFFF', cardBorder: '#E8E4E0',
  accent:      '#69152B', text: '#2D2D2D', textMuted: '#6B6B6B',
  presentBg:   '#E8F5E9', presentText: '#2E7D32',
  absentBg:    '#FFEBEE', absentText:  '#C62828',
  lateBg:      '#FFF8E1', lateText:    '#F9A825',
};

const dark = {
  bg:          '#0a0a0a', card: '#111111', cardBorder: '#222222',
  accent:      '#9e2323', text: '#FFFFFF', textMuted: '#AAAAAA',
  presentBg:   '#0d2e1a', presentText: '#4caf7d',
  absentBg:    '#2e0d0d', absentText:  '#e05555',
  lateBg:      '#2e200d', lateText:    '#f0b429',
};

export default function Asistencias() {
  const [hasMounted, setHasMounted] = useState(false);
  const params = useLocalSearchParams();
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;

  const rawEmpleado = params.numEmpleado ?? params.id_empleado ?? params.id ?? '';
  const numEmpleado = Array.isArray(rawEmpleado) ? rawEmpleado[0] : String(rawEmpleado);
  const rawNombre   = params.nombre ?? params.name ?? '';
  const n           = Array.isArray(rawNombre) ? rawNombre[0] : String(rawNombre);
  const rawApellido = params.apellido ?? params.apellidos ?? '';
  const ap          = Array.isArray(rawApellido) ? rawApellido[0] : String(rawApellido);
  const rawMateria  = params.materia ?? params.asignatura ?? '';
  const materia     = Array.isArray(rawMateria) ? rawMateria[0] : String(rawMateria) || undefined;

  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)])
  );

  const [todos, setTodos]         = useState<any[]>([]);
  const [clases, setClases]       = useState<{ clase_id: number; label: string }[]>([]);
  const [filtro, setFiltro]       = useState<number | null>(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [editando, setEditando]         = useState(false);
  const [guardando, setGuardando]       = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [cancelando, setCancelando]     = useState(false);
  const [infoModal, setInfoModal]       = useState<{ visible: boolean; titulo: string; mensaje: string }>({
    visible: false, titulo: '', mensaje: '',
  });

  useEffect(() => { setHasMounted(true); }, []);

  useEffect(() => {
    if (!hasMounted || !numEmpleado) return;
    const fetchAsistencias = async () => {
      try {
        const res  = await fetch(`${API}/api/maestro/asistencias_hoy/${numEmpleado}`);
        const data = await res.json();
        if (!res.ok) { setError(data.mensaje || 'Error al cargar asistencias.'); return; }
        setTodos(data);

        // Construir lista de clases únicas por clase_id (evita duplicados por nombre igual)
        const mapaClases = new Map<number, any>();
        data.forEach((a: any) => { if (!mapaClases.has(a.clase_id)) mapaClases.set(a.clase_id, a); });
        const clasesArr = [...mapaClases.values()];

        // Si dos clases tienen el mismo nombre de materia, agregar el grupo para distinguirlas
        const conteoMateria: Record<string, number> = {};
        clasesArr.forEach(c => { conteoMateria[c.materia] = (conteoMateria[c.materia] || 0) + 1; });
        const clasesConLabel = clasesArr.map(c => ({
          clase_id: c.clase_id,
          label: conteoMateria[c.materia] > 1
            ? `${c.materia} (${c.grupo || c.clase_id})`
            : c.materia,
        }));

        setClases(clasesConLabel);
        if (clasesConLabel.length >= 1) setFiltro(clasesConLabel[0].clase_id);
      } catch { setError('No se pudo conectar al servidor.'); }
      finally { setLoading(false); }
    };
    fetchAsistencias();
  }, [hasMounted, numEmpleado]);

  if (!hasMounted) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  const asistencias = todos.filter(a => a.clase_id === filtro);
  const presentes   = asistencias.filter(a => a.estado === 'Presente').length;
  const ausentes    = asistencias.filter(a => a.estado === 'Ausente').length;
  const tardanzas   = asistencias.filter(a => a.estado === 'Tardanza').length;

  const getStatusColors = (estado: string) => {
    if (estado === 'Presente') return { bg: C.presentBg, text: C.presentText };
    if (estado === 'Ausente')  return { bg: C.absentBg,  text: C.absentText  };
    return { bg: C.lateBg, text: C.lateText };
  };

  const ESTADOS = ['Presente', 'Tardanza', 'Ausente'];

  const toggleEstado = (index: number) => {
    const item      = asistencias[index];
    const actualIdx = todos.indexOf(item);
    const nextEstado = ESTADOS[(ESTADOS.indexOf(item.estado) + 1) % ESTADOS.length];
    const nuevos = [...todos];
    nuevos[actualIdx] = { ...item, estado: nextEstado };
    setTodos(nuevos);
  };

  const guardarLista = async () => {
    setGuardando(true);
    try {
      const resp = await fetch(`${API}/api/maestro/pasar_lista`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alumnos: asistencias }),
      });
      if (resp.ok) {
        Alert.alert('✅ Guardado', 'Lista de asistencia guardada correctamente.');
        setEditando(false);
      } else { Alert.alert('Error', 'No se pudo guardar la lista.'); }
    } catch { Alert.alert('Error', 'No se pudo conectar al servidor.'); }
    finally { setGuardando(false); }
  };

  // ── CANCELAR CLASE — abrir modal de confirmación ──
  const cancelarClase = () => {
    if (!filtro) {
      Alert.alert('Sin datos', 'No hay clase seleccionada.');
      return;
    }
    setModalVisible(true);
  };

  // ── Confirmar cancelación desde el modal ──
  const confirmarCancelacion = async () => {
    if (!filtro) return;
    setCancelando(true);
    try {
      const resp = await fetch(`${API}/api/maestro/cancelar_clase/${filtro}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await resp.json();
      setModalVisible(false);
      if (resp.ok) {
        setTodos(prev => prev.map(a =>
          a.clase_id === filtro ? { ...a, estado: 'Presente' } : a
        ));
        setInfoModal({ visible: true, titulo: '✅ Clase cancelada', mensaje: data.mensaje || 'Todos los alumnos fueron marcados como Presente.' });
      } else if (resp.status === 409) {
        setInfoModal({ visible: true, titulo: '⚠️ Ya cancelada hoy', mensaje: data.mensaje || 'Esta clase ya fue cancelada hoy. Solo se puede cancelar una vez por día.' });
      } else {
        setInfoModal({ visible: true, titulo: 'Error', mensaje: data.mensaje || 'No se pudo completar la operación.' });
      }
    } catch {
      setModalVisible(false);
      setInfoModal({ visible: true, titulo: 'Error de conexión', mensaje: 'No se pudo conectar al servidor.' });
    } finally {
      setCancelando(false);
    }
  };

  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materia} params={flatParams}>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>

        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: C.accent }]}>📅  Asistencias – Hoy</Text>
          {!loading && !error && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                style={[styles.btnAccion, { backgroundColor: C.card, borderColor: '#555' }]}
                onPress={cancelarClase}
              >
                <Text style={[styles.btnAccionText, { color: '#aaa' }]}>CANCELAR 🚫</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnAccion, { backgroundColor: C.card, borderColor: '#555' }]}
                onPress={() => {
                  if (!filtro) { Alert.alert('Sin datos', 'No hay clase seleccionada.'); return; }
                  Linking.openURL(`${API}/api/maestro/exportar_asistencias/${filtro}`);
                }}
              >
                <Text style={[styles.btnAccionText, { color: '#aaa' }]}>EXCEL 📥</Text>
              </TouchableOpacity>
              {editando ? (
                <TouchableOpacity
                  style={[styles.btnAccion, { backgroundColor: C.accent, borderColor: C.accent }]}
                  onPress={guardarLista}
                  disabled={guardando}
                >
                  <Text style={styles.btnAccionText}>{guardando ? '...' : 'GUARDAR 💾'}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.btnAccion, { backgroundColor: C.card, borderColor: C.accent }]}
                  onPress={() => setEditando(true)}
                >
                  <Text style={[styles.btnAccionText, { color: C.accent }]}>LISTA ✏️</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {clases.length > 1 && (
          <ScrollView
            horizontal showsHorizontalScrollIndicator={false}
            style={styles.filtroScroll} contentContainerStyle={styles.filtroContainer}
          >
            {clases.map((c) => (
              <TouchableOpacity
                key={c.clase_id}
                style={[
                  styles.filtroChip,
                  { backgroundColor: C.card, borderColor: C.cardBorder },
                  filtro === c.clase_id && { backgroundColor: C.accent, borderColor: C.accent },
                ]}
                onPress={() => setFiltro(c.clase_id)}
              >
                <Text style={[styles.filtroText, { color: C.textMuted }, filtro === c.clase_id && { color: '#fff' }]}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {loading ? (
          <ActivityIndicator size="large" color={C.accent} style={{ marginTop: 60 }} />
        ) : error ? (
          <Text style={[styles.errorText, { color: dark.absentText }]}>{error}</Text>
        ) : (
          <>
            <View style={styles.summaryRow}>
              {[
                { label: 'Presentes', num: presentes, color: C.presentBg, tColor: C.presentText },
                { label: 'Ausentes',  num: ausentes,  color: C.absentBg,  tColor: C.absentText  },
                { label: 'Tardanzas', num: tardanzas, color: C.lateBg,    tColor: C.lateText    },
              ].map((box, idx) => (
                <View key={idx} style={[styles.summaryBox, { backgroundColor: box.color }]}>
                  <Text style={[styles.summaryNum,   { color: box.tColor }]}>{box.num}</Text>
                  <Text style={[styles.summaryLabel, { color: box.tColor, opacity: 0.7 }]}>{box.label}</Text>
                </View>
              ))}
            </View>

            {asistencias.length === 0 ? (
              <Text style={[styles.note, { color: C.textMuted }]}>No hay alumnos registrados.</Text>
            ) : (
              asistencias.map((item, i) => {
                const colors = getStatusColors(item.estado);
                return (
                  <View key={i} style={[styles.attendanceItem, { backgroundColor: C.card, borderColor: C.cardBorder }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.attendanceName, { color: C.text }]}>{item.nombre}</Text>
                      {clases.length > 1 && item.grupo ? (
                        <Text style={[styles.attendanceMateria, { color: C.textMuted }]}>{item.grupo}</Text>
                      ) : null}
                    </View>
                    <TouchableOpacity
                      disabled={!editando}
                      style={[styles.statusBadge, { backgroundColor: colors.bg }]}
                      onPress={() => toggleEstado(i)}
                    >
                      <Text style={[styles.statusText, { color: colors.text }]}>
                        {item.estado} {editando ? '↕' : ''}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </>
        )}
      </ScrollView>

      {/* ── Modal de confirmación cancelar clase ── */}
      <Modal
        transparent
        animationType="fade"
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: C.card, borderColor: C.cardBorder }]}>
            <Text style={[styles.modalTitle, { color: C.accent }]}>⚠️ Cancelar clase</Text>
            <Text style={[styles.modalMsg, { color: C.text }]}>
              Esto marcará a <Text style={{ fontWeight: '900' }}>TODOS</Text> los alumnos de{' '}
              <Text style={{ fontWeight: '900' }}>
                {clases.find(c => c.clase_id === filtro)?.label ?? 'esta clase'}
              </Text>{' '}
              como Presente, sobreescribiendo cualquier registro previo de hoy.
            </Text>
            <Text style={[styles.modalSub, { color: C.textMuted }]}>¿Confirmar?</Text>
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: C.card, borderColor: '#555', borderWidth: 1 }]}
                onPress={() => setModalVisible(false)}
                disabled={cancelando}
              >
                <Text style={[styles.modalBtnText, { color: C.textMuted }]}>No, volver</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: C.accent }]}
                onPress={confirmarCancelacion}
                disabled={cancelando}
              >
                <Text style={styles.modalBtnText}>
                  {cancelando ? 'Procesando...' : 'Sí, marcar todos presente'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Modal de info (resultado de cancelación) ── */}
      <Modal
        transparent
        animationType="fade"
        visible={infoModal.visible}
        onRequestClose={() => setInfoModal(m => ({ ...m, visible: false }))}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: C.card, borderColor: C.cardBorder }]}>
            <Text style={[styles.modalTitle, { color: C.accent }]}>{infoModal.titulo}</Text>
            <Text style={[styles.modalMsg, { color: C.text }]}>{infoModal.mensaje}</Text>
            <TouchableOpacity
              style={[styles.modalBtn, { backgroundColor: C.accent, marginTop: 8 }]}
              onPress={() => setInfoModal(m => ({ ...m, visible: false }))}
            >
              <Text style={styles.modalBtnText}>Entendido</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  container:        { flexGrow: 0, padding: 20, paddingBottom: 60 },
  headerRow:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title:            { fontSize: 19, fontWeight: '800' },
  btnAccion:        { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  btnAccionText:    { color: '#fff', fontSize: 11, fontWeight: '900' },
  filtroScroll:     { marginBottom: 16 },
  filtroContainer:  { gap: 8, paddingRight: 8 },
  filtroChip:       { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  filtroText:       { fontSize: 12, fontWeight: '600' },
  summaryRow:       { flexDirection: 'row', marginBottom: 16, gap: 8 },
  summaryBox:       { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center' },
  summaryNum:       { fontSize: 22, fontWeight: '900' },
  summaryLabel:     { fontSize: 10, fontWeight: '700', marginTop: 2 },
  attendanceItem:   { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1 },
  attendanceName:   { fontSize: 14, fontWeight: '600' },
  attendanceMateria:{ fontSize: 11, marginTop: 2 },
  statusBadge:      { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  statusText:       { fontSize: 11, fontWeight: '800' },
  errorText:        { textAlign: 'center', marginTop: 40, fontSize: 14, fontWeight: '600' },
  note:             { fontSize: 12, marginTop: 20, textAlign: 'center', fontStyle: 'italic' },
  modalOverlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalBox:         { width: '100%', maxWidth: 420, borderRadius: 16, padding: 24, borderWidth: 1 },
  modalTitle:       { fontSize: 18, fontWeight: '900', marginBottom: 12 },
  modalMsg:         { fontSize: 14, lineHeight: 22, marginBottom: 8 },
  modalSub:         { fontSize: 12, marginBottom: 20 },
  modalBtns:        { flexDirection: 'row', gap: 10 },
  modalBtn:         { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  modalBtnText:     { color: '#fff', fontSize: 13, fontWeight: '800' },
});
