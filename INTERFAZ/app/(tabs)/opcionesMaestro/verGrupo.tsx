// ============================================================
// opcionesMaestro/verGrupo.tsx — MODO DUAL (CLASES INDEPENDIENTES)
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
  pillHorarioBg:   '#EAEAEA',
  pillHorarioTxt:  '#444444',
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
  pillHorarioBg:   '#222222',
  pillHorarioTxt:  '#CCCCCC',
};

export default function VerGrupo() {
  const [hasMounted, setHasMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Guardamos las clases individuales del maestro devueltas por el endpoint actualizado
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
        // Consumimos tu endpoint original de grupos, ahora reestructurado por clase_id
        const resp = await fetch(`${API_URL}/api/maestro/grupos/${numEmpleado}`);
        const data = await resp.json();
        if (Array.isArray(data)) {
          setClases(data);
        } else {
          setClases([]);
        }
      } catch (e) {
        Alert.alert("Error", "No se pudo conectar con el servidor.");
      } finally {
        setLoading(false);
      }
    };
    if (numEmpleado) cargarClasesYAlumnos();
  }, [numEmpleado]);

  // Función interna para limpiar y formatear el nombre de forma 100% segura
  const formatearNombre = (alumno: any): string => {
    if (!alumno) return 'Sin nombre';

    // Extraemos de forma segura las posibles llaves que mande tu API en Flask
    const p = alumno.ap_paterno ?? alumno.apellido_paterno ?? alumno.apellidoPaterno ?? '';
    const m = alumno.ap_materno ?? alumno.apellido_materno ?? alumno.apellidoMaterno ?? '';
    const nom = alumno.nombre ?? alumno.name ?? alumno.nombres ?? '';

    // Filtramos individualmente cada string antes de unirlos
    const piezas = [p, m, nom].map(val => {
      if (val === null || val === undefined) return '';
      const s = String(val).trim();
      // Si la palabra es literalmente undefined o vacía, la descartamos
      if (s.toLowerCase() === 'undefined' || s === '') return '';
      return s;
    });

    // Unimos las piezas que sí tengan texto válido
    const nombreCompleto = piezas.filter(Boolean).join(' ');

    return nombreCompleto || 'Sin nombre';
  };

  // Función para exportar a Excel adaptada a los metadatos de la clase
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
        const nombreCompleto = formatearNombre(alumno);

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

  if (!hasMounted || loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}>
      <ActivityIndicator size="large" color={C.accent} />
    </View>
  );

  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materiaGlobal} params={params}>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>
        
        {/* VISTA 1: DETALLE DE LA CLASE SELECCIONADA */}
        {claseSeleccionada ? (
          <View>
            {/* Encabezado de Navegación Interna */}
            <TouchableOpacity 
              style={styles.backBtn} 
              onPress={() => setClaseSeleccionada(null)}
            >
              <Text style={[styles.backBtnText, { color: C.accent }]}>⬅️ Volver a Clases</Text>
            </TouchableOpacity>

            <View style={styles.headerRow}>
              <Text style={[styles.title, { color: C.text }]}>👥 Grupo: {claseSeleccionada.grupo_nombre}</Text>
              
              {/* Badges/Píldoras informativas del bloque actual */}
              <View style={styles.pillsContainer}>
                <View style={[styles.pillMateria, { backgroundColor: C.pillMateriaBg, borderColor: C.accent }]}>
                  <Text style={[styles.pillMateriaText, { color: C.pillMateriaTxt }]}>
                    📖 {claseSeleccionada.materia}
                  </Text>
                </View>

                <View style={[styles.pillHorario, { backgroundColor: C.pillHorarioBg }]}>
                  <Text style={[styles.pillHorarioText, { color: C.pillHorarioTxt }]}>
                    🕒 {claseSeleccionada.dias} — {claseSeleccionada.horario}
                  </Text>
                </View>
              </View>

              <Text style={[styles.subtitle, { color: C.textMuted }]}>
                Aula: {claseSeleccionada.aula || 'N/A'} | {claseSeleccionada.alumnos.length} Alumnos Inscritos
              </Text>
            </View>

            {/* Botón de descarga para el bloque específico */}
            <TouchableOpacity 
              style={[styles.actionExcelBtn, { backgroundColor: C.accent }]} 
              onPress={() => descargarExcel(
                claseSeleccionada.grupo_nombre, 
                claseSeleccionada.materia, 
                claseSeleccionada.horario,
                claseSeleccionada.alumnos
              )}
            >
              <Text style={styles.actionExcelBtnText}>EXPORTAR LISTA A EXCEL 📥</Text>
            </TouchableOpacity>

            {/* TABLA DE ALUMNOS EN PANTALLA CON SOPORTE PARA DESLIZAR (SCROLL) HORIZONTAL */}
            <ScrollView horizontal={true} showsHorizontalScrollIndicator={true}>
              <View style={[styles.table, { borderColor: C.cardBorder, width: '100%', minWidth: 500 }]}>
                <View style={[styles.tableRow, { backgroundColor: C.accent }]}>
                  <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 1.5, textAlign: 'left' }]}>No. Control</Text>
                  <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 4.0, textAlign: 'left' }]}>Nombre del Alumno</Text>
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
                      <Text style={[styles.tableCell, { flex: 4.0, color: C.text, fontSize: 12, fontWeight: '500' }]} numberOfLines={1}>
                        {formatearNombre(alumno)}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>
          </View>
        ) : (
          /* VISTA 2: PANEL PRINCIPAL (SELECCIÓN DE CLASES INDEPENDIENTES) */
          <View>
            <View style={styles.headerRow}>
              <Text style={[styles.title, { color: C.text }]}>Grupos</Text>
              <Text style={[styles.subtitle, { color: C.textMuted }]}>
                Selecciona una clase para ver sus estudiantes o bajar el reporte detallado.
              </Text>
            </View>

            {clases.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={[styles.emptyText, { color: C.textMuted }]}>No tienes clases asignadas actualmente.</Text>
              </View>
            ) : (
              clases.map((item, index) => (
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
                    
                    <Text style={[styles.groupDetail, { color: C.text, fontWeight: '700' }]}>
                      Grupo: <Text style={{ fontWeight: '500' }}>{item.grupo_nombre}</Text>
                    </Text>

                    <Text style={[styles.groupDetail, { color: C.textMuted }]}>
                      📅 {item.dias} — 🕒 {item.horario}
                    </Text>

                    <Text style={[styles.groupDetail, { color: C.textMuted }]}>
                      Aula: <Text style={{ fontWeight: '600', color: C.text }}>{item.aula || 'N/A'}</Text> | {item.alumnos ? item.alumnos.length : 0} Alumnos
                    </Text>
                  </View>
                  <Text style={{ fontSize: 18, color: C.textMuted, marginLeft: 8 }}>➔</Text>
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
  groupInfo: { flex: 1, gap: 3 },
  rowInline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  groupTitle: { fontSize: 16, fontWeight: '800', flex: 1, marginRight: 8 },
  claseIdTag: { fontSize: 11, fontStyle: 'italic' },
  groupDetail: { fontSize: 13 },
  
  pillsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 6 },
  pillMateria: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  pillMateriaText: { fontSize: 11, fontWeight: '700' },
  pillHorario: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  pillHorarioText: { fontSize: 11, fontWeight: '700' },

  actionExcelBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  actionExcelBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900', letterSpacing: 0.5 },
  table: { borderRadius: 10, overflow: 'hidden', borderWidth: 1, marginTop: 5 },
  tableHeaderText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  tableRow: { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center' },
  tableCell: { flex: 1 },
  note: { fontSize: 11, marginTop: 30, textAlign: 'center', fontStyle: 'italic' },
});