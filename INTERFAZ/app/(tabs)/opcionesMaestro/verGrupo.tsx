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

// ─── PALETAS DE COLORES INSTITUCIONALES ──────────────────────
const light = {
  bg:              '#FDFCFB',
  card:            '#FFFFFF',
  cardBorder:      '#E8E4E0',
  accent:          '#69152B', // Guinda institucional
  text:            '#2D2D2D',
  textMuted:       '#6B6B6B',
  rowAlt:          '#F9F7F5',
};

const dark = {
  bg:              '#0a0a0a',
  card:            '#111111',
  cardBorder:      '#222222',
  accent:          '#9e2323', // Rojo vibrante
  text:            '#FFFFFF',
  textMuted:       '#AAAAAA',
  rowAlt:          '#111111',
};

export default function VerGrupo() {
  const [hasMounted, setHasMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [grupos, setGrupos] = useState<any[]>([]);
  
  const scheme = useColorScheme();
  const C = scheme === 'dark' ? dark : light;
  const params = useLocalSearchParams();

  // Parámetros heredados del login del maestro
  const numEmpleado = String(params.numEmpleado ?? params.id ?? '');
  const n = String(params.nombre ?? '');
  const ap = String(params.apellido ?? '');
  const materia = params.materia ? String(params.materia) : undefined;

  useEffect(() => {
    setHasMounted(true);
    const cargarGruposYAlumnos = async () => {
      try {
        // Hacemos el fetch a tu backend de Flask
        const resp = await fetch(`${API_URL}/api/maestro/grupos/${numEmpleado}`);
        const data = await resp.json();
        setGrupos(data);
      } catch (e) {
        Alert.alert("Error", "No se pudo conectar con el servidor para obtener los grupos.");
      } finally {
        setLoading(false);
      }
    };
    if (numEmpleado) cargarGruposYAlumnos();
  }, [numEmpleado]);

  // ─── FUNCIÓN PARA DESCARGAR EXCEL (WEB COMPATIBLE) ───────────
  const descargarExcel = (grupoNombre: string, listaAlumnos: any[]) => {
    if (!listaAlumnos || listaAlumnos.length === 0) {
      Alert.alert("Aviso", "Este grupo no contiene alumnos inscritos.");
      return;
    }

    try {
      // 1. Construir plantilla XML/HTML estructurada para Excel
      let excelTemplate = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head><meta charset="UTF-8"></head>
        <body>
          <table border="1">
            <tr style="background-color: #69152B; color: #FFFFFF; font-weight: bold;">
              <th colspan="4" style="font-size: 16px; padding: 10px;">LISTA DE ASISTENCIA - GRUPO: ${grupoNombre}</th>
            </tr>
            <tr style="background-color: #E8E4E0; font-weight: bold;">
              <th style="width: 150px;">Número de Control</th>
              <th style="width: 250px;">Nombre Completo</th>
              <th style="width: 120px;">Especialidad</th>
              <th style="width: 100px;">Firma / Asistencia</th>
            </tr>
      `;

      // 2. Inyectar dinámicamente las filas de los alumnos
      listaAlumnos.forEach((alumno) => {
        const nombreCompleto = `${alumno.ap_paterno || ''} ${alumno.ap_materno || ''} ${alumno.nombre || ''}`.trim();
        excelTemplate += `
          <tr>
            <td style="mso-number-format:'\\@'; text-align: center;">${alumno.no_control || ''}</td>
            <td>${nombreCompleto}</td>
            <td>${alumno.especialidad || 'Técnico'}</td>
            <td></td>
          </tr>
        `;
      });

      excelTemplate += `
          </table>
        </body>
        </html>
      `;

      // 3. Crear el trigger de descarga en el DOM
      const dataUri = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(excelTemplate);
      const link = document.createElement('a');
      link.href = dataUri;
      link.download = `Lista_Grupo_${grupoNombre.replace(/\s+/g, '_')}.xls`;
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
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} materia={materia} params={params}>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>
        
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: C.text }]}>🏫 Mis Grupos</Text>
          <Text style={[styles.subtitle, { color: C.textMuted }]}>
            Docente: {n} {ap}
          </Text>
        </View>

        {grupos.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: C.textMuted }]}>
              No tienes grupos asignados actualmente.
            </Text>
          </View>
        ) : (
          grupos.map((item, index) => (
            <View 
              key={index} 
              style={[styles.groupCard, { backgroundColor: C.card, borderColor: C.cardBorder }]}
            >
              {/* Información General del Grupo */}
              <View style={styles.groupInfo}>
                <Text style={[styles.groupTitle, { color: C.accent }]}>
                  Grupo: {item.grupo_nombre}
                </Text>
                <Text style={[styles.groupDetail, { color: C.text }]}>
                  Aula: <Text style={{ fontWeight: '700' }}>{item.aula || 'N/A'}</Text>
                </Text>
                <Text style={[styles.groupDetail, { color: C.textMuted }]}>
                  Total: {item.alumnos ? item.alumnos.length : 0} alumnos inscritos
                </Text>
              </View>

              {/* Botón de acción para el Excel */}
              <TouchableOpacity 
                style={[styles.downloadBtn, { backgroundColor: C.accent }]} 
                onPress={() => descargarExcel(item.grupo_nombre, item.alumnos || [])}
              >
                <Text style={styles.downloadBtnText}>DESCARGAR LISTA 📥</Text>
              </TouchableOpacity>
            </View>
          ))
        )}

        <Text style={[styles.note, { color: C.textMuted }]}>
          Las listas de asistencia se exportan en formato compatible con Microsoft Excel (.xls).
        </Text>
      </ScrollView>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, paddingBottom: 60 },
  headerRow: { marginBottom: 25 },
  title: { fontSize: 24, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 4, fontWeight: '500' },
  emptyContainer: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 14, fontStyle: 'italic' },
  groupCard: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  groupInfo: { flex: 1, paddingRight: 10 },
  groupTitle: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  groupDetail: { fontSize: 13, marginBottom: 2 },
  downloadBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  downloadBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  note: { fontSize: 11, marginTop: 25, textAlign: 'center', fontStyle: 'italic' },
});
