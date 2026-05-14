// ============================================================
// opcionesMaestro/Clases.tsx
// ============================================================
// Pantalla de clases del maestro.
// El maestro puede VER y EDITAR el horario y los días
// de cada una de sus clases asignadas.
// ============================================================


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 1 – IMPORTACIONES                               │
// │                                                         │
// │  • useState / useEffect → estado local y fetch inicial. │
// │  • Modal     → ventana emergente para editar la clase.  │
// │  • TextInput → campos de texto editables dentro del     │
// │    modal (horario y días).                              │
// │  • Alert     → confirmación nativa antes de guardar.    │
// │  • KeyboardAvoidingView → evita que el teclado tape     │
// │    los campos de texto en móvil.                        │
// └─────────────────────────────────────────────────────────┘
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
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 2 – URL DEL SERVIDOR                            │
// │                                                         │
// │  Usa la misma variable de entorno que el resto del      │
// │  proyecto. Cámbiala en .env si es necesario:            │
// │    EXPO_PUBLIC_API_URL=https://TU-APP.up.railway.app    │
// └─────────────────────────────────────────────────────────┘
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://proyectocbtis-production.up.railway.app';


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 3 – TIPOS DE DATO                               │
// │                                                         │
// │  ClaseItem  → lo que devuelve GET /api/maestro/horario  │
// │  ClaseEdita → estado local del modal de edición         │
// │    (null = modal cerrado, ClaseItem = modal abierto)    │
// └─────────────────────────────────────────────────────────┘
interface ClaseItem {
  clase_id: number;
  materia:  string;
  grupo:    string;
  horario:  string;   // ej. "07:00–09:00"
  dias:     string;   // ej. "Lun–Mié–Vie"
}


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 4 – COMPONENTE PRINCIPAL Clases                 │
// │                                                         │
// │  Flujo general:                                         │
// │   1. Lee numEmpleado y datos del maestro de params.     │
// │   2. Al montarse llama a GET /api/maestro/horario/:id.  │
// │   3. Mientras carga   → spinner.                        │
// │   4. Si falla         → error + botón reintentar.       │
// │   5. Sin clases       → aviso.                          │
// │   6. Con datos        → tarjeta por cada clase.         │
// │   7. Al tocar "Editar"→ abre modal con campos editables.│
// │   8. Al guardar       → PUT /api/maestro/horario/:id/:c │
// │      y actualiza la lista sin recargar toda la pantalla.│
// └─────────────────────────────────────────────────────────┘
export default function Clases() {

  // ── 4a. Parámetros de navegación ─────────────────────────
  const params = useLocalSearchParams();

  const rawEmpleado = params.numEmpleado ?? params.id_empleado ?? params.id ?? '';
  const numEmpleado = Array.isArray(rawEmpleado) ? rawEmpleado[0] : String(rawEmpleado);

  const rawNombre   = params.nombre ?? params.name ?? '';
  const n           = Array.isArray(rawNombre) ? rawNombre[0] : String(rawNombre);

  const rawApellido = params.apellido ?? params.apellidos ?? '';
  const ap          = Array.isArray(rawApellido) ? rawApellido[0] : String(rawApellido);

  const rawMateria  = params.materia ?? params.asignatura ?? '';
  const materia     = Array.isArray(rawMateria)
    ? rawMateria[0]
    : String(rawMateria) || undefined;

  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)])
  );


  // ── 4b. Estado local ─────────────────────────────────────
  // clases      → lista que se pinta en pantalla
  // cargando    → spinner mientras dura el fetch
  // error       → mensaje de error o null
  // claseEditar → la clase que se está editando en el modal
  //               (null = modal cerrado)
  // editHorario → valor del campo horario dentro del modal
  // editDias    → valor del campo días dentro del modal
  // guardando   → true mientras el PUT está en curso
  const [clases,       setClases]       = useState<ClaseItem[]>([]);
  const [cargando,     setCargando]     = useState(true);
  const [error,        setError]        = useState<string | null>(null);
  const [claseEditar,  setClaseEditar]  = useState<ClaseItem | null>(null);
  const [editHoraInicio, setEditHoraInicio] = useState('');
  const [editHoraFin,    setEditHoraFin]    = useState('');
  const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'];

  const [editDias, setEditDias] = useState<string[]>([]);

  const toggleDia = (dia: string) => {
    setEditDias(prev =>
      prev.includes(dia) ? prev.filter(d => d !== dia) : [...prev, dia]
    );
  };
  const [guardando,    setGuardando]    = useState(false);


  // ── 4c. Función de carga ──────────────────────────────────
  // Llama a GET /api/maestro/horario/<numEmpleado> y guarda
  // el resultado en `clases`. Se reutiliza en "Reintentar".
  const cargarClases = async () => {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await fetch(`${API_URL}/api/maestro/horario/${numEmpleado}`);

      if (!respuesta.ok) {
        const body = await respuesta.json().catch(() => ({}));
        throw new Error(body.mensaje ?? `Error del servidor (${respuesta.status})`);
      }

      const datos: ClaseItem[] = await respuesta.json();
      setClases(datos);

    } catch (err: any) {
      setError(err.message ?? 'No se pudo conectar al servidor.');
    } finally {
      setCargando(false);
    }
  };


  // ── 4d. useEffect – carga al montar ──────────────────────
  useEffect(() => {
    cargarClases();
  }, []);


  // ── 4e. Abrir modal de edición ────────────────────────────
  // Cuando el maestro toca "Editar" en una tarjeta:
  // 1. Se guarda la clase completa en `claseEditar`
  // 2. Se pre-llenan los campos del modal con los valores
  //    actuales de horario y días
  const abrirEditor = (clase: ClaseItem) => {
    setClaseEditar(clase);
    const partes = (clase.horario === '--' ? '' : clase.horario)
      .replace('–', '-').split('-');
    setEditHoraInicio(partes[0]?.trim() ?? '');
    setEditHoraFin(partes[1]?.trim() ?? '');
    const diasStr = clase.dias === '--' ? '' : clase.dias;
    const diasArr = diasStr ? diasStr.replace(/–/g, '-').split('-').map((d: string) => d.trim()).filter(Boolean) : [];
    setEditDias(diasArr);
  };


  // ── 4f. Guardar cambios ───────────────────────────────────
  // Llama a PUT /api/maestro/horario/<numEmpleado>/<clase_id>
  // con el nuevo horario y días.
  // Si el servidor responde OK, actualiza la tarjeta en la
  // lista local sin necesidad de recargar todo.
  const guardarCambios = async () => {
    if (!claseEditar) return;

    const regexHora = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!editHoraInicio.trim() || !editHoraFin.trim()) {
      Alert.alert('Campos vacíos', 'Ingresa la hora de inicio y fin.');
      return;
    }
    if (!regexHora.test(editHoraInicio.trim()) || !regexHora.test(editHoraFin.trim())) {
      Alert.alert('Formato incorrecto', 'Usa formato 24h: HH:MM\nEjemplo: 07:00  o  13:30');
      return;
    }
    if (editDias.length === 0) {
      Alert.alert('Campos vacíos', 'Selecciona al menos un día antes de guardar.');
      return;
    }

    const horarioFinal = `${editHoraInicio.trim()}-${editHoraFin.trim()}`;
    const diasFinal = editDias.join('-');

    setGuardando(true);
    try {
      const respuesta = await fetch(
        `${API_URL}/api/maestro/horario/${numEmpleado}/${claseEditar.clase_id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            horario: horarioFinal,
            dias:    diasFinal,
          }),
        }
      );

      if (!respuesta.ok) {
        const body = await respuesta.json().catch(() => ({}));
        throw new Error(body.mensaje ?? `Error al guardar (${respuesta.status})`);
      }

      // Actualiza solo la tarjeta modificada en la lista local
      setClases(prev =>
        prev.map(c =>
          c.clase_id === claseEditar.clase_id
            ? { ...c, horario: horarioFinal, dias: diasFinal }
            : c
        )
      );

      setClaseEditar(null);
      Alert.alert('Guardado', 'El horario se actualizó correctamente.');

    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'No se pudo guardar.');
    } finally {
      setGuardando(false);
    }
  };


  // ── 4g. Render: CARGA ─────────────────────────────────────
  if (cargando) {
    return (
      <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materia} params={flatParams}>
        <View style={styles.centrado}>
          <ActivityIndicator size="large" color="#9e2323" />
          <Text style={styles.textoInfo}>Cargando clases…</Text>
        </View>
      </HamburgerMaestro>
    );
  }


  // ── 4h. Render: ERROR ─────────────────────────────────────
  if (error) {
    return (
      <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materia} params={flatParams}>
        <View style={styles.centrado}>
          <Text style={styles.textoError}>⚠  {error}</Text>
          <TouchableOpacity style={styles.btnReintentar} onPress={cargarClases}>
            <Text style={styles.btnReintentarTexto}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      </HamburgerMaestro>
    );
  }


  // ── 4i. Render: SIN CLASES ───────────────────────────────
  if (clases.length === 0) {
    return (
      <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materia} params={flatParams}>
        <View style={styles.centrado}>
          <Text style={styles.textoInfo}>No tienes clases asignadas actualmente.</Text>
        </View>
      </HamburgerMaestro>
    );
  }


  // ── 4j. Render: LISTA DE CLASES + MODAL ──────────────────
  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materia} params={flatParams}>

      <ScrollView contentContainerStyle={styles.container}>

        {/* Encabezado */}
        <Text style={styles.title}>Mis Clases</Text>
        <Text style={styles.subtitle}>
          {clases.length} {clases.length === 1 ? 'clase asignada' : 'clases asignadas'}
        </Text>

        {/* Tarjeta por cada clase */}
        {clases.map((item, i) => (
          <View key={i} style={styles.classCard}>

            {/* Fila superior: grupo + id */}
            <View style={styles.classCardTop}>
              <Text style={styles.classGroup}>{item.grupo}</Text>
              <Text style={styles.claseId}>Clase #{item.clase_id}</Text>
            </View>

            {/* Nombre de la materia */}
            <Text style={styles.classMateria}>{item.materia}</Text>

            {/* Divisor */}
            <View style={styles.divider} />

            {/* Días */}
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>📅  Días</Text>
              <Text style={styles.infoValue}>{item.dias}</Text>
            </View>

            {/* Horario */}
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>🕐  Horario</Text>
              <Text style={styles.infoValue}>{item.horario}</Text>
            </View>

            {/* Botón editar */}
            <TouchableOpacity
              style={styles.btnEditar}
              onPress={() => abrirEditor(item)}
            >
              <Text style={styles.btnEditarTexto}>✏️  Editar horario</Text>
            </TouchableOpacity>

          </View>
        ))}

      </ScrollView>


      {/* ── MODAL DE EDICIÓN ──────────────────────────────── */}
      {/* Se muestra cuando claseEditar no es null.           */}
      {/* KeyboardAvoidingView sube el contenido cuando el   */}
      {/* teclado aparece en pantallas pequeñas.             */}
      <Modal
        visible={claseEditar !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setClaseEditar(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalBox}>

            {/* Título del modal */}
            <Text style={styles.modalTitle}>Editar horario</Text>
            <Text style={styles.modalSubtitle}>
              {claseEditar?.materia}  ·  {claseEditar?.grupo}
            </Text>

            {/* Campo: Horario — dos campos separados para forzar formato 24h */}
            <Text style={styles.inputLabel}>Horario (formato 24h)</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.inputLabel, { marginBottom: 4 }]}>Inicio</Text>
                <TextInput
                  style={styles.input}
                  value={editHoraInicio}
                  onChangeText={setEditHoraInicio}
                  placeholder="07:00"
                  placeholderTextColor="#444"
                  keyboardType="numeric"
                  maxLength={5}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.inputLabel, { marginBottom: 4 }]}>Fin</Text>
                <TextInput
                  style={styles.input}
                  value={editHoraFin}
                  onChangeText={setEditHoraFin}
                  placeholder="09:00"
                  placeholderTextColor="#444"
                  keyboardType="numeric"
                  maxLength={5}
                />
              </View>
            </View>

            {/* Campo: Días */}
            <Text style={styles.inputLabel}>Días</Text>
            <View style={styles.diasRow}>
              {DIAS_SEMANA.map(dia => (
                <TouchableOpacity
                  key={dia}
                  style={[styles.diaBtn, editDias.includes(dia) && styles.diaBtnActive]}
                  onPress={() => toggleDia(dia)}
                >
                  <Text style={[styles.diaBtnText, editDias.includes(dia) && styles.diaBtnTextActive]}>
                    {dia}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Botones del modal */}
            <View style={styles.modalBtns}>

              {/* Cancelar — cierra el modal sin guardar */}
              <TouchableOpacity
                style={styles.btnCancelar}
                onPress={() => setClaseEditar(null)}
                disabled={guardando}
              >
                <Text style={styles.btnCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>

              {/* Guardar — llama a guardarCambios() */}
              <TouchableOpacity
                style={[styles.btnGuardar, guardando && styles.btnGuardarDisabled]}
                onPress={guardarCambios}
                disabled={guardando}
              >
                {guardando
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={styles.btnGuardarTexto}>Guardar</Text>
                }
              </TouchableOpacity>

            </View>

          </View>
        </KeyboardAvoidingView>
      </Modal>

    </HamburgerMaestro>
  );
}


// ┌─────────────────────────────────────────────────────────┐
// │  BLOQUE 5 – ESTILOS                                     │
// │                                                         │
// │  Mismo esquema del proyecto:                            │
// │   • Fondo oscuro  #0a0a0a / #111                        │
// │   • Acento rojo   #9e2323                               │
// │   • Texto blanco / gris                                 │
// └─────────────────────────────────────────────────────────┘
const styles = StyleSheet.create({

  // ── Contenedor ScrollView ─────────────────────────────────
  container: {
    flexGrow: 1,
    backgroundColor: '#0a0a0a',
    padding: 20,
    paddingBottom: 60,
  },

  // ── Encabezado ────────────────────────────────────────────
  title: {
    color: '#9e2323',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    color: '#555',
    fontSize: 13,
    marginBottom: 20,
  },

  // ── Tarjeta de clase ──────────────────────────────────────
  classCard: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#9e2323',
  },
  classCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  classGroup: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 17,
  },
  claseId: {
    color: '#444',
    fontSize: 11,
  },
  classMateria: {
    color: '#9e2323',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
    textTransform: 'capitalize',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#222',
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  infoLabel: {
    color: '#555',
    fontSize: 13,
  },
  infoValue: {
    color: '#ccc',
    fontSize: 13,
    fontWeight: '500',
    maxWidth: '60%',
    textAlign: 'right',
  },

  // ── Botón editar dentro de la tarjeta ────────────────────
  btnEditar: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#9e2323',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  btnEditarTexto: {
    color: '#9e2323',
    fontSize: 13,
    fontWeight: '600',
  },

  // ── Estados de carga / error / vacío ─────────────────────
  centrado: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#0a0a0a',
  },
  textoInfo: {
    color: '#555',
    fontSize: 14,
    marginTop: 12,
    textAlign: 'center',
  },
  textoError: {
    color: '#9e2323',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  btnReintentar: {
    borderWidth: 1,
    borderColor: '#9e2323',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 28,
  },
  btnReintentarTexto: {
    color: '#9e2323',
    fontSize: 14,
    fontWeight: '600',
  },

  // ── Modal de edición ──────────────────────────────────────
  // overlay → fondo semitransparente oscuro detrás del modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  // modalBox → caja blanca/oscura centrada con el formulario
  modalBox: {
    backgroundColor: '#1a1a1a',
    borderRadius: 14,
    padding: 24,
    width: '100%',
    maxWidth: 420,
    borderTopWidth: 3,
    borderTopColor: '#9e2323',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  modalSubtitle: {
    color: '#666',
    fontSize: 13,
    marginBottom: 20,
    textTransform: 'capitalize',
  },

  // ── Campos de texto del modal ─────────────────────────────
  inputLabel: {
    color: '#888',
    fontSize: 12,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    color: '#fff',
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
  },

  // ── Botones del modal ─────────────────────────────────────
  modalBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  btnCancelar: {
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  btnCancelarTexto: {
    color: '#666',
    fontSize: 14,
  },
  btnGuardar: {
    backgroundColor: '#9e2323',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 24,
    minWidth: 90,
    alignItems: 'center',
  },
  btnGuardarDisabled: {
    opacity: 0.5,
  },
  btnGuardarTexto: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  diasRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  diaBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#1a1a1a',
  },
  diaBtnActive: {
    backgroundColor: '#9e2323',
    borderColor: '#9e2323',
  },
  diaBtnText: {
    color: '#666',
    fontSize: 13,
    fontWeight: '600',
  },
  diaBtnTextActive: {
    color: '#fff',
  },
});
