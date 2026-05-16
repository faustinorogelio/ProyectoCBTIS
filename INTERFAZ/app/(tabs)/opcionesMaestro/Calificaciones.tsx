// ============================================================
// opcionesMaestro/Calificaciones.tsx — MODO DUAL CON SELECTOR
// ============================================================

import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TextInput, 
  TouchableOpacity, ActivityIndicator, Alert, useColorScheme,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Picker } from '@react-native-picker/picker'; // Componente para filtrar materias
import HamburgerMaestro from '../../../components/HamburgerMaestro';

const API_URL = "https://proyectocbtis-production.up.railway.app";

// ─── PALETAS DE COLORES ──────────────────────────────────────
const light = {
  bg:              '#FDFCFB',
  card:            '#FFFFFF',
  cardBorder:      '#E8E4E0',
  accent:          '#69152B', // Guinda institucional
  text:            '#2D2D2D',
  textMuted:       '#6B6B6B',
  inputBg:         '#F0EDEB',
  inputBorder:     '#D4C8C0',
  rowAlt:          '#F9F7F5',
};

const dark = {
  bg:              '#0a0a0a',
  card:            '#111111',
  cardBorder:      '#222222',
  accent:          '#9e2323', // Rojo vibrante
  text:            '#FFFFFF',
  textMuted:       '#AAAAAA',
  inputBg:         '#1a1a1a',
  inputBorder:     '#333333',
  rowAlt:          '#111111',
};

interface Alumno {
  estudiante_id: number;
  no_control: string;
  nombre: string;
  p1: string;
  p2: string;
  p3: string;
  calificaciones_id: number | null;
}

interface Clase {
  clase_id: number;
  materia: string;
  grupo_nombre: string;
  aula: string;
  alumnos: Alumno[];
}

export default function Calificaciones() {
  const [hasMounted, setHasMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  
  // Estados para agrupar por materia
  const [clases, setClases] = useState<Clase[]>([]);
  const [claseSeleccionadaId, setClaseSeleccionadaId] = useState<number | null>(null);
  const [alumnosFiltrados, setAlumnosFiltrados] = useState<Alumno[]>([]);
  
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;
  const params = useLocalSearchParams();

  const numEmpleado = String(params.numEmpleado ?? params.id ?? '');
  const n = String(params.nombre ?? '');
  const ap = String(params.apellido ?? '');
  const materiaParam = params.materia ? String(params.materia) : undefined;

  // Carga inicial estructurada por materias y alumnos
  useEffect(() => {
    setHasMounted(true);
    const cargarEstructuraMaestro = async () => {
      try {
        // Consumimos el endpoint optimizado que junta grupos y calificaciones
        const resp = await fetch(`${API_URL}/api/maestro/grupos/${numEmpleado}`);
        const data = await resp.json();
        
        if (resp.ok && data.length > 0) {
          setClases(data);
          
          // Por defecto, seleccionamos la primera materia o la que venga por params
          let claseInicial = data[0];
          if (materiaParam) {
            const encontrada = data.find((c: Clase) => c.materia.toLowerCase() === materiaParam.toLowerCase());
            if (encontrada) claseInicial = encontrada;
          }
          
          setClaseSeleccionadaId(claseInicial.clase_id);
          setAlumnosFiltrados(claseInicial.alumnos);
        } else {
          Alert.alert("Aviso", "No tienes materias asignadas vigentes.");
        }
      } catch (e) {
        Alert.alert("Error", "No se pudo conectar con el servidor");
      } finally {
        setLoading(false);
      }
    };

    if (numEmpleado) cargarEstructuraMaestro();
  }, [numEmpleado]);

  // Cambiar de materia en tiempo real usando el Picker
  const handleCambioMateria = (claseId: number) => {
    setClaseSeleccionadaId(claseId);
    const claseEncontrada = clases.find(c => c.clase_id === claseId);
    if (claseEncontrada) {
      setAlumnosFiltrados(claseEncontrada.alumnos);
    }
  };

  // Modificar la nota directamente en la lista mutada en memoria
  const handleEdit = (index: number, campo: string, valor: string) => {
    const nuevaLista = [...alumnosFiltrados];
    // Conservamos el valor como texto en el input para no romper la escritura del usuario
    nuevaLista[index][campo as 'p1' | 'p2' | 'p3'] = valor;
    setAlumnosFiltrados(nuevaLista);
  };

  // Guardar cambios masivos en el backend
  const guardarCambios = async () => {
    if (alumnosFiltrados.length === 0) return;
    
    try {
      setGuardando(true);
      
      // Mapeamos los datos al formato numérico que procesa tu bucle en Flask
      const payload = {
        alumnos: alumnosFiltrados.map(al => ({
          calificaciones_id: al.calificaciones_id,
          p1: parseFloat(al.p1) || 0.0,
          p2: parseFloat(al.p2) || 0.0,
          p3: parseFloat(al.p3) || 0.0
        }))
      };

      const resp = await fetch(`${API_URL}/api/maestro/actualizar_nota`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (resp.ok) {
        Alert.alert("Éxito", "Calificaciones de la materia actualizadas");
        
        // Sincronizamos los cambios guardados con el estado global de clases
        setClases(prev => prev.map(c => 
          c.clase_id === claseSeleccionadaId ? { ...c, alumnos: alumnosFiltrados } : c
        ));
      } else {
        Alert.alert("Error", "El servidor no pudo procesar la actualización");
      }
    } catch (e) {
      Alert.alert("Error", "No se pudieron guardar los cambios");
    } finally {
      setGuardando(false);
    }
  };

  if (!hasMounted || loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}>
      <ActivityIndicator size="large" color={C.accent} />
    </View>
  );

  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materiaParam} params={params}>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>
        
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: C.accent }]}>📊 Calificaciones</Text>
          <TouchableOpacity 
            style={[styles.saveBtn, { backgroundColor: C.card, borderColor: C.accent }, guardando && { opacity: 0.5 }]} 
            onPress={guardarCambios}
            disabled={guardando}
          >
            <Text style={[styles.saveBtnText, { color: C.accent }]}>
              {guardando ? "GUARDANDO..." : "GUARDAR 💾"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ─── SELECTOR DE MATERIA DINÁMICO ─── */}
        <View style={[styles.pickerWrapper, { backgroundColor: C.card, borderColor: C.cardBorder }]}>
          <Text style={[styles.pickerLabel, { color: C.textMuted }]}>Materia / Grupo Actual:</Text>
          <Picker
            selectedValue={claseSeleccionadaId}
            onValueChange={(itemValue) => handleCambioMateria(Number(itemValue))}
            dropdownIconColor={C.text}
            style={{ color: C.text }}
          >
            {clases.map((clase) => (
              <Picker.Item 
                key={clase.clase_id} 
                label={`${clase.materia} — Grp: ${clase.grupo_nombre}`} 
                value={clase.clase_id}
                color={scheme === 'dark' ? '#FFF' : '#2D2D2D'}
              />
            ))}
          </Picker>
        </View>

        {/* Tabla de Alumnos */}
        <View style={[styles.table, { borderColor: C.cardBorder }]}>
          {/* Encabezado */}
          <View style={[styles.tableRow, { backgroundColor: C.accent }]}>
            <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2.5, textAlign: 'left' }]}>Alumno</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P1</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P2</Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>P3</Text>
          </View>

          {/* Filas Dinámicas */}
          {alumnosFiltrados.map((item, i) => (
            <View key={item.no_control || i} style={[styles.tableRow, { backgroundColor: i % 2 === 0 ? C.bg : C.rowAlt }]}>
              <Text style={[styles.tableCell, { flex: 2.5, textAlign: 'left', color: C.text, fontSize: 11 }]} numberOfLines={1}>
                {item.nombre}
              </Text>
              
              {['p1', 'p2', 'p3'].map((parcial) => (
                <TextInput
                  key={parcial}
                  style={[styles.inputCell, { 
                    backgroundColor: C.inputBg, 
                    color: C.text, 
                    borderColor: C.inputBorder 
                  }]}
                  keyboardType="numeric"
                  maxLength={4}
                  value={String(item[parcial as 'p1' | 'p2' | 'p3'] ?? '0')}
                  onChangeText={(v) => handleEdit(i, parcial, v)}
                />
              ))}
            </View>
          ))}
        </View>

        <Text style={[styles.note, { color: C.textMuted }]}>
          Los cambios se verán reflejados en la boleta del alumno al guardar.
        </Text>
      </ScrollView>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, paddingBottom: 60 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 20, fontWeight: '800' },
  saveBtn: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8, borderWidth: 1.5 },
  saveBtnText: { fontSize: 11, fontWeight: '900' },
  pickerWrapper: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 20 },
  pickerLabel: { fontSize: 11, fontWeight: '700', marginBottom: -5, marginTop: 2 },
  table: { width: '100%', borderRadius: 12, overflow: 'hidden', borderWidth: 1 },
  tableHeaderText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  tableRow: { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 12, alignItems: 'center' },
  tableCell: { flex: 1, textAlign: 'center' },
  inputCell: {
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 3,
    borderRadius: 6,
    fontSize: 14,
    paddingVertical: 6,
    borderWidth: 1,
    fontWeight: '600'
  },
  note: { fontSize: 11, marginTop: 18, textAlign: 'center', fontStyle: 'italic' },
});