// ============================================================
// opcionesMaestro/verGrupo.tsx — MODO DUAL (LIGHT/DARK)
// ============================================================

import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, 
  TouchableOpacity, ActivityIndicator, Alert, useColorScheme 
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

const API_URL = "https://proyectocbtis-production.up.railway.app";

const light = {
  bg:              '#FDFCFB',
  card:            '#FFFFFF',
  cardBorder:      '#E8E4E0',
  accent:          '#69152B', // Guinda institucional
  text:            '#2D2D2D',
  textMuted:       '#6B6B6B',
  rowAlt:          '#F9F7F5',
  pillMateriaBg:   '#F5E8EB',
  pillMateriaTxt:  '#69152B',
};

const dark = {
  bg:              '#0a0a0a',
  card:            '#111111',
  cardBorder:      '#222222',
  accent:          '#9e2323', // Rojo vibrante
  text:            '#FFFFFF',
  textMuted:       '#AAAAAA',
  rowAlt:          '#161616',
  pillMateriaBg:   '#2A1014',
  pillMateriaTxt:  '#CF6679',
};

export default function VerGrupo() {
  const [hasMounted, setHasMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [grupos, setGrupos] = useState<any[]>([]);
  
  const [grupoSeleccionado, setGrupoSeleccionado] = useState<any | null>(null);
  
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;
  const params = useLocalSearchParams();

  const numEmpleado = String(params.numEmpleado ?? params.id ?? '');
  const n = String(params.nombre ?? '');
  const ap = String(params.apellido ?? '');
  const materiaGlobal = params.materia ? String(params.materia) : undefined;

  useEffect(() => {
    setHasMounted(true);
    const cargarGruposYAlumnos = async () => {
      try {
        const resp = await fetch(`${API_URL}/api/maestro/grupos/${numEmpleado}`);
        const data = await resp.json();
        setGrupos(data);
      } catch (e) {
        Alert.alert("Error", "No se pudo conectar con el servidor.");
      } finally {
        setLoading(false);
      }
    };
    if (numEmpleado) cargarGruposYAlumnos();
  }, [numEmpleado]);

  const descargarExcel = (grupoNombre: string, materiaNombre: string, listaAlumnos: any[]) => {
    if (!listaAlumnos || listaAlumnos.length === 0) {
      Alert.alert("Aviso", "Este grupo no contiene alumnos inscritos.");
      return;
    }
    try {
      let excelTemplate = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head><meta charset="UTF-8"></head>
        <body>
          <table border="1">
            <tr style="background-color: #69152B; color: #FFFFFF; font-weight: bold;">
              <th colspan="3" style="font-size: 15px; padding: 10px;">LISTA DE ASISTENCIA - GRUPO: ${grupoNombre} (${materiaNombre})</th>
            </tr>
            <tr style="background-color: #E8E4E0; font-weight: bold;">
              <th style="width: 150px;">Número de Control</th>
              <th style="width: 300px;">Nombre Completo</th>
              <th style="width: 150px;">Especialidad</th>
            </tr>
      `;

      listaAlumnos.forEach((alumno) => {
        const nombreCompleto = `${alumno.ap_paterno || ''} ${alumno.ap_materno || ''} ${alumno.nombre || ''}`.trim();
        excelTemplate += `
          <tr>
            <td style="mso-number-format:'\\@'; text-align: center;">${alumno.no_control || ''}</td>
            <td>${nombreCompleto}</td>
            <td>${alumno.especialidad || 'Técnico'}</td>
          </tr>
        `;
      });

      excelTemplate += `</table></body></html>`;

      const dataUri = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(excelTemplate);
      const link = document.createElement('a');
      link.href = dataUri;
      link.download = `Lista_${grupoNombre.replace(/\s+/g, '_')}.xls`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      Alert.alert("Error", "Ocurrió un problema generando el archivo Excel.");
    }
  };

  if (!hasMounted || loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}>
      <ActivityIndicator size="large" color={C.accent} />
    </View>
  );

  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materiaGlobal} params={params}>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>
        
        {/* VISTA 1: DETALLE DEL GRUPO SELECCIONADO */}
        {grupoSeleccionado ? (
          <View>
            <TouchableOpacity 
              style={styles.backBtn} 
              onPress={() => setGrupoSeleccionado(null)}
            >
              <Text style={[styles.backBtnText, { color: C.accent }]}>⬅️ Volver a Grupos</Text>
            </TouchableOpacity>

            <View style={styles.headerRow}>
              <Text style={[styles.title, { color: C.text }]}>👥 {grupoSeleccionado.grupo_nombre}</Text>
              
              {/* Etiqueta de la materia en los detalles superiores */}
              <View style={[styles.pillMateria, { backgroundColor: C.pillMateriaBg, borderColor: C.accent }]}>
                <Text style={[styles.pillMateriaText, { color: C.pillMateriaTxt }]}>
                  📖 {grupoSeleccionado.materia || grupoSeleccionado.materia_nombre || materiaGlobal || 'Clase Asignada'}
                </Text>
              </View>

              <Text style={[styles.subtitle, { color: C.textMuted }]}>
                Aula: {grupoSeleccionado.aula || 'N/A'} | {grupoSeleccionado.alumnos.length} Alumnos
              </Text>
            </View>

            <TouchableOpacity 
              style={[styles.actionExcelBtn, { backgroundColor: C.accent }]} 
              onPress={() => descargarExcel(
                grupoSeleccionado.grupo_nombre, 
                grupoSeleccionado.materia || grupoSeleccionado.materia_nombre || 'Asignatura', 
                grupoSeleccionado.alumnos
              )}
            >
              <Text style={styles.actionExcelBtnText}>EXPORTAR LISTA A EXCEL 📥</Text>
            </TouchableOpacity>

            {/* TABLA DE ALUMNOS */}
            <View style={[styles.table, { borderColor: C.cardBorder }]}>
              <View style={[styles.tableRow, { backgroundColor: C.accent }]}>
                <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 1.5, textAlign: 'left' }]}>No. Control</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2.5, textAlign: 'left' }]}>Nombre del Alumno</Text>
              </View>

              {grupoSeleccionado.alumnos.length === 0 ? (
                <View style={{ padding: 20 }}>
                  <Text style={{ color: C.textMuted, textAlign: 'center', fontStyle: 'italic' }}>Sin alumnos inscritos.</Text>
                </View>
              ) : (
                grupoSeleccionado.alumnos.map((alumno: any, i: number) => (
                  <View key={i} style={[styles.tableRow, { backgroundColor: i % 2 === 0 ? C.bg : C.rowAlt }]}>
                    <Text style={[styles.tableCell, { flex: 1.5, color: C.textMuted, fontSize: 12, fontWeight: '600' }]}>
                      {alumno.no_control}
                    </Text>
                    <Text style={[styles.tableCell, { flex: 2.5, color: C.text, fontSize: 12, fontWeight: '500' }]} numberOfLines={1}>
                      {`${alumno.ap_paterno} ${alumno.ap_materno} ${alumno.nombre}`}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </View>
        ) : (
          /* VISTA 2: PANEL PRINCIPAL (SELECCIÓN DE GRUPOS) */
          <View>
            <View style={styles.headerRow}>
              <Text style={[styles.title, { color: C.text }]}>🏫 Mis Grupos</Text>
              <Text style={[styles.subtitle, { color: C.textMuted }]}>Selecciona un grupo para gestionar la lista o exportar reportes.</Text>
            </View>

            {grupos.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={[styles.emptyText, { color: C.textMuted }]}>No tienes grupos asignados actualmente.</Text>
              </View>
            ) : (
              grupos.map((item, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={[styles.groupCard, { backgroundColor: C.card, borderColor: C.cardBorder }]}
                  onPress={() => setGrupoSeleccionado(item)}
                  activeOpacity={0.7}
                >
                  <View style={styles.groupInfo}>
                    <Text style={[styles.groupTitle, { color: C.accent }]}>Grupo: {item.grupo_nombre}</Text>
                    
                    {/* Indicador de Materia por Tarjeta */}
                    <Text style={[styles.groupDetail, { color: C.text }]}>
                      Asignatura: <Text style={{ fontWeight: '700', fontStyle: 'italic' }}>
                        {item.materia || item.materia_nombre || materiaGlobal || 'Clase Asignada'}
                      </Text>
                    </Text>

                    <Text style={[styles.groupDetail, { color: C.text }]}>Aula: <Text style={{ fontWeight: '600' }}>{item.aula || 'N/A'}</Text></Text>
                    <Text style={[styles.groupDetail, { color: C.textMuted }]}>{item.alumnos ? item.alumnos.length : 0} Alumnos asignados</Text>
                  </View>
                  <Text style={{ fontSize: 18, color: C.textMuted }}>➔</Text>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        <Text style={[styles.note, { color: C.textMuted }]}>
          Sistema de Control Escolar CBTis 149.
        </Text>
      </ScrollView>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, paddingBottom: 60 },
  headerRow: { marginBottom: 20, gap: 4 },
  title: { fontSize: 22, fontWeight: '800' },
  subtitle: { fontSize: 12, marginTop: 2, fontWeight: '500' },
  backBtn: { marginBottom: 15, alignSelf: 'flex-start', paddingVertical: 4 },
  backBtnText: { fontSize: 14, fontWeight: '700' },
  emptyContainer: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 14, fontStyle: 'italic' },
  groupCard: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 16,
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 1,
  },
  groupInfo: { flex: 1, gap: 2 },
  groupTitle: { fontSize: 18, fontWeight: '800', marginBottom: 2 },
  groupDetail: { fontSize: 13 },
  
  // Estilo de la píldora de materia superior
  pillMateria: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    marginVertical: 6,
  },
  pillMateriaText: { fontSize: 11, fontWeight: '700' },

  actionExcelBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  actionExcelBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900', letterSpacing: 0.5 },
  table: { width: '100%', borderRadius: 10, overflow: 'hidden', borderWidth: 1, marginTop: 5 },
  tableHeaderText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  tableRow: { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center' },
  tableCell: { flex: 1 },
  note: { fontSize: 11, marginTop: 30, textAlign: 'center', fontStyle: 'italic' },
});