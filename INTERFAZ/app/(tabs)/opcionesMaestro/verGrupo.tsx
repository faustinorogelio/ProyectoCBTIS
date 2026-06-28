// ============================================================
// opcionesMaestro/verGrupo.tsx — MODIFICADO Y CORREGIDO
// ============================================================

import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, Dimensions,
  TouchableOpacity, ActivityIndicator, Alert, useColorScheme 
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

const API_URL = "https://proyectocbtis-production.up.railway.app";
const { width: SCREEN_WIDTH } = Dimensions.get('window');

const light = {
  bg:              '#FDFCFB',
  card:            '#FFFFFF',
  cardBorder:      '#E8E4E0',
  accent:          '#69152B', 
  text:            '#2D2D2D',
  textMuted:       '#6B6B6B',
  rowAlt:          '#F9F7F5',
  pillMateriaBg:   '#F5E8EB',
  pillMateriaTxt:  '#69152B',
  pillHorarioBg:   '#EAEAEA',
  pillHorarioTxt:  '#444444',
};

const dark = {
  bg:              '#0a0a0a',
  card:            '#111111',
  cardBorder:      '#222222',
  accent:          '#9e2323', 
  text:            '#FFFFFF',
  textMuted:       '#AAAAAA',
  rowAlt:          '#161616',
  pillMateriaBg:   '#2A1014',
  pillMateriaTxt:  '#CF6679',
  pillHorarioBg:   '#222222',
  pillHorarioTxt:  '#CCCCCC',
};

export default function VerGrupo() {
  const [hasMounted, setHasMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [clases, setClases] = useState<any[]>([]);
  const [claseSeleccionada, setClaseSeleccionada] = useState<any | null>(null);
  
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;
  const params = useLocalSearchParams();

  const numEmpleado = String(params.numEmpleado ?? params.id ?? '');
  const n = String(params.nombre ?? '');
  const ap = String(params.apellido ?? '');
  const materiaGlobal = params.materia ? String(params.materia) : undefined;

  useEffect(() => {
    setHasMounted(true);
    const cargarClasesYAlumnos = async () => {
      try {
        const resp = await fetch(`${API_URL}/api/maestro/grupos/${numEmpleado}`);
        const data = await resp.json();
        
        if (Array.isArray(data)) {
          setClases(data);
          
          // 🚨 ALERTA DE DIAGNÓSTICO TEMPORAL
          if (data.length > 0) {
            Alert.alert(
              "DIAGNÓSTICO API",
              `Llaves encontradas: ${Object.keys(data[0]).join(', ')}\n\n` +
              `horario: ${data[0].horario}\n` +
              `dias: ${data[0].dias}\n` +
              `horario_completo: ${data[0].horario_completo}`,
              [{ text: "OK" }]
            );
          } else {
            Alert.alert("DIAGNÓSTICO API", "La API regresó una lista vacía [].");
          }

        } else {
          setClases([]);
          Alert.alert("DIAGNÓSTICO API", "La respuesta no es un Array: " + JSON.stringify(data));
        }
      } catch (e) {
        Alert.alert("Error", "No se pudo conectar con el servidor.");
      } finally {
        setLoading(false);
      }
    };
    if (numEmpleado) cargarClasesYAlumnos();
  }, [numEmpleado]);
  const obtenerNombreFuerzaBruta = (alumno: any): string => {
    if (!alumno) return 'Sin nombre';
    const verificar = (val: any) => {
      if (!val || String(val).toLowerCase().trim() === 'undefined' || String(val).toLowerCase().trim() === 'null') {
        return '';
      }
      return String(val).trim();
    };

    const p   = verificar(alumno.ap_paterno || alumno.apellido_paterno || alumno.apellidoPaterno);
    const m   = verificar(alumno.ap_materno || alumno.apellido_materno || alumno.apellidoMaterno);
    const nom = verificar(alumno.nombre || alumno.name || alumno.nombres);

    let completo = `${p} ${m} ${nom}`.replace(/\s+/g, ' ').trim();

    if (!completo) {
      const valores = Object.values(alumno).map(v => verificar(v)).filter(v => v.length > 0 && !v.includes('233160'));
      if (valores.length > 0) return valores.join(' ');
      return 'Sin nombre';
    }
    return completo;
  };

  const descargarExcel = (grupoNombre: string, materiaNombre: string, horario: string, listaAlumnos: any[]) => {
    if (!listaAlumnos || listaAlumnos.length === 0) {
      Alert.alert("Aviso", "Esta clase no contiene alumnos inscritos.");
      return;
    }
    try {
      let excelTemplate = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head><meta charset="UTF-8"></head>
        <body>
          <table border="1">
            <tr style="background-color: #69152B; color: #FFFFFF; font-weight: bold;">
              <th colspan="3" style="font-size: 14px; padding: 10px; text-align: center;">
                LISTA DE ASISTENCIA - GRUPO: ${grupoNombre} | MATERIA: ${materiaNombre} (${horario})
              </th>
            </tr>
            <tr style="background-color: #E8E4E0; font-weight: bold;">
              <th style="width: 150px;">Número de Control</th>
              <th style="width: 300px;">Nombre Completo</th>
              <th style="width: 150px;">Especialidad</th>
            </tr>
      `;

      listaAlumnos.forEach((alumno) => {
        const nombreCompleto = obtenerNombreFuerzaBruta(alumno);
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
      link.download = `Lista_${grupoNombre}_${materiaNombre.replace(/\s+/g, '_')}.xls`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      Alert.alert("Error", "Ocurrió un problema generando el archivo Excel.");
    }
  };

  // Helper para pintar el horario de manera segura sin importar cómo responda la API
  const resolverHorarioTexto = (item: any) => {
    if (item.dias && item.horario) {
      return { dias: item.dias, horas: item.horario };
    }
    const bruto = item.horario_completo || item.horario || '';
    if (bruto && bruto !== '--') {
      return { dias: 'Horario', horas: bruto };
    }
    return { dias: '--', horas: '--' };
  };

  if (!hasMounted || loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}>
      <ActivityIndicator size="large" color={C.accent} />
    </View>
  );

  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materiaGlobal} params={params}>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>
        
        {claseSeleccionada ? (
          <View style={styles.fullWidthWrapper}>
            <TouchableOpacity style={styles.backBtn} onPress={() => setClaseSeleccionada(null)}>
              <Text style={[styles.backBtnText, { color: C.accent }]}>⬅️ Volver a Clases</Text>
            </TouchableOpacity>

            <View style={styles.headerRow}>
              <Text style={[styles.title, { color: C.text }]}>👥 Grupo: {claseSeleccionada.grupo_nombre}</Text>
              <View style={styles.pillsContainer}>
                <View style={[styles.pillMateria, { backgroundColor: C.pillMateriaBg, borderColor: C.accent }]}>
                  <Text style={[styles.pillMateriaText, { color: C.pillMateriaTxt }]}>📖 {claseSeleccionada.materia}</Text>
                </View>
                <View style={[styles.pillHorario, { backgroundColor: C.pillHorarioBg }]}>
                  <Text style={[styles.pillHorarioText, { color: C.pillHorarioTxt }]}>
                    🕒 {resolverHorarioTexto(claseSeleccionada).dias} — {resolverHorarioTexto(claseSeleccionada).horas}
                  </Text>
                </View>
              </View>
              <Text style={[styles.subtitle, { color: C.textMuted }]}>
                Aula: {claseSeleccionada.aula || 'N/A'} | {claseSeleccionada.alumnos.length} Alumnos Inscritos
              </Text>
            </View>

            <TouchableOpacity 
              style={[styles.actionExcelBtn, { backgroundColor: C.accent }]} 
              onPress={() => descargarExcel(claseSeleccionada.grupo_nombre, claseSeleccionada.materia, claseSeleccionada.horario, claseSeleccionada.alumnos)}
            >
              <Text style={styles.actionExcelBtnText}>EXPORTAR LISTA A EXCEL 📥</Text>
            </TouchableOpacity>

            {/* 🌟 SCROLL HORIZONTAL DE ANCHO FIJO PARA CENTRADO ABSOLUTO */}
            <View style={styles.tableContainerContainer}>
              <ScrollView 
                horizontal={true} 
                showsHorizontalScrollIndicator={true}
                contentContainerStyle={styles.centerScrollContent}
              >
                <View style={[styles.table, { borderColor: C.cardBorder, width: 540 }]}>
                  <View style={[styles.tableRow, { backgroundColor: C.accent }]}>
                    <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 1.5, textAlign: 'left' }]}>No. Control</Text>
                    <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 4.5, textAlign: 'left' }]}>Nombre del Alumno</Text>
                  </View>

                  {claseSeleccionada.alumnos.length === 0 ? (
                    <View style={{ padding: 20, width: '100%' }}>
                      <Text style={{ color: C.textMuted, textAlign: 'center', fontStyle: 'italic' }}>Sin alumnos inscritos en esta clase.</Text>
                    </View>
                  ) : (
                    claseSeleccionada.alumnos.map((alumno: any, i: number) => (
                      <View key={i} style={[styles.tableRow, { backgroundColor: i % 2 === 0 ? C.bg : C.rowAlt }]}>
                        <Text style={[styles.tableCell, { flex: 1.5, color: C.textMuted, fontSize: 12, fontWeight: '600' }]}>
                          {alumno.no_control}
                        </Text>
                        <Text style={[styles.tableCell, { flex: 4.5, color: C.text, fontSize: 12, fontWeight: '500' }]}>
                          {obtenerNombreFuerzaBruta(alumno)}
                        </Text>
                      </View>
                    ))
                  )}
                </View>
              </ScrollView>
            </View>
          </View>
        ) : (
          <View style={styles.fullWidthWrapper}>
            <View style={styles.headerRow}>
              <Text style={[styles.title, { color: C.text }]}>Grupos</Text>
              <Text style={[styles.subtitle, { color: C.textMuted }]}>Selecciona una clase para ver sus estudiantes.</Text>
            </View>

            {clases.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={[styles.emptyText, { color: C.textMuted }]}>No tienes clases asignadas actualmente.</Text>
              </View>
            ) : (
              clases.map((item, index) => {
                const infoHorario = resolverHorarioTexto(item);
                return (
                  <TouchableOpacity 
                    key={item.clase_id || index} 
                    style={[styles.groupCard, { backgroundColor: C.card, borderColor: C.cardBorder }]}
                    onPress={() => setClaseSeleccionada(item)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.groupInfo}>
                      <View style={styles.rowInline}>
                        <Text style={[styles.groupTitle, { color: C.accent }]}>{item.materia}</Text>
                        <Text style={[styles.claseIdTag, { color: C.textMuted }]}>ID: #{item.clase_id}</Text>
                      </View>
                      <Text style={[styles.groupDetail, { color: C.text, fontWeight: '700' }]}>Grupo: {item.grupo_nombre}</Text>
                      
                      {/* 🌟 MUESTRA DÍAS Y HORAS PARSEADOS CORRECTAMENTE */}
                      <Text style={[styles.groupDetail, { color: C.textMuted }]}>
                        📅 {infoHorario.dias} — 🕒 {infoHorario.horas}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 18, color: C.textMuted, marginLeft: 8 }}>➔</Text>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}

        <Text style={[styles.note, { color: C.textMuted }]}>Sistema de Control Escolar CBTis 149.</Text>
      </ScrollView>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, paddingBottom: 60, alignItems: 'center' },
  fullWidthWrapper: { width: '100%', alignItems: 'center' },
  headerRow: { marginBottom: 20, gap: 4, width: '100%' },
  title: { fontSize: 22, fontWeight: '800' },
  subtitle: { fontSize: 12, marginTop: 2, fontWeight: '500' },
  backBtn: { marginBottom: 15, alignSelf: 'flex-start', paddingVertical: 4 },
  backBtnText: { fontSize: 14, fontWeight: '700' },
  emptyContainer: { padding: 40, alignItems: 'center', width: '100%' },
  emptyText: { fontSize: 14, fontStyle: 'italic' },
  groupCard: { width: '100%', borderRadius: 14, borderWidth: 1.5, padding: 16, marginBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', elevation: 1 },
  groupInfo: { flex: 1, gap: 3 },
  rowInline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  groupTitle: { fontSize: 16, fontWeight: '800', flex: 1, marginRight: 8 },
  claseIdTag: { fontSize: 11, fontStyle: 'italic' },
  groupDetail: { fontSize: 13 },
  pillsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 6 },
  pillMateria: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  pillMateriaText: { fontSize: 11, fontWeight: '700' },
  pillHorario: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
  pillHorarioText: { fontSize: 11, fontWeight: '700' },
  actionExcelBtn: { width: '100%', paddingVertical: 12, borderRadius: 8, alignItems: 'center', marginBottom: 20 },
  actionExcelBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900', letterSpacing: 0.5 },
  
  // Contenedor rígido para centrar la caja de scroll horizontal en la pantalla
  tableContainerContainer: {
    width: SCREEN_WIDTH - 40,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  table: { borderRadius: 10, overflow: 'hidden', borderWidth: 1 },
  tableHeaderText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  tableRow: { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center' },
  tableCell: { flex: 1 },
  note: { fontSize: 11, marginTop: 30, textAlign: 'center', fontStyle: 'italic', width: '100%' },
});