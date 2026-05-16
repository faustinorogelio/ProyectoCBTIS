// ============================================================
// PANTALLA: AdminProtocoloACME (DARK/LIGHT MODE)
// ============================================================
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, useColorScheme } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';
import { MenuCategorias } from './MenuCategorias';
import { FormularioACME } from './FormularioACME';
import { Categoria, Accion } from './types';
import { useAppColorScheme } from '../../../hooks/useAppColorScheme';
// ─── PALETAS DE COLORES ────────────────────────────────────────
const light = {
  bg: '#FDFCFB',
  text: '#2D2D2D',
  accent: '#69152B', // Guinda institucional
  card: '#FFFFFF',
  divider: '#E8E4E0',
};

const dark = {
  bg: '#000000',
  text: '#FFFFFF',
  accent: '#9e2323', // Rojo vibrante
  card: '#121212',
  divider: '#1a1a1a',
};

export default function AdminProtocoloACME() {
  const params = useLocalSearchParams<any>();
  const [categoria, setCategoria] = useState<Categoria>('');
  const [accion, setAccion] = useState<Accion>('');

  // Detección de tema
  const scheme = useAppColorScheme();
  const C = scheme === 'dark' ? dark : light;

  const n = String(params.nombre ?? '');
  const ap = `${params.apellido_paterno ?? ''} ${params.apellido_materno ?? ''}`.trim();
  const numEmpleado = String(params.numEmpleado ?? '');

  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} params={params}>
      <ScrollView style={[styles.main, { backgroundColor: C.bg }]}>
        
        {/* NIVEL 1: Selección de Categoría */}
        {categoria === '' && <MenuCategorias onSelect={setCategoria} />}

        {/* NIVEL 2: Selección de Acción (ACME) */}
        {categoria !== '' && accion === '' && (
          <View style={styles.container}>
            <TouchableOpacity onPress={() => setCategoria('')}>
              <Text style={[styles.backBtn, { color: C.accent }]}>← Volver a Categorías</Text>
            </TouchableOpacity>
            
            <Text style={[styles.categoryTitle, { color: C.text }]}>
                {categoria.toUpperCase()}
            </Text>

            <View style={styles.acmeGrid}>
              {[
                { id: 'A', label: 'AGREGAR', color: '#4caf7d' },
                { id: 'C', label: 'CONSULTAR', color: '#3498db' },
                { id: 'M', label: 'MODIFICAR', color: '#f0b429' },
                { id: 'E', label: 'ELIMINAR', color: '#e05555' },
              ].map((btn) => (
                <TouchableOpacity 
                  key={btn.id} 
                  style={[
                    styles.acmeBtn, 
                    { borderColor: btn.color, backgroundColor: scheme === 'dark' ? 'transparent' : C.card }
                  ]} 
                  onPress={() => setAccion(btn.id as Accion)}
                >
                  <Text style={[styles.acmeBtnText, { color: btn.color }]}>{btn.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* NIVEL 3: Formulario Final */}
        {categoria !== '' && accion !== '' && (
          <View style={styles.container}>
            <TouchableOpacity onPress={() => setAccion('')}>
              <Text style={[styles.backBtn, { color: C.accent }]}>← Volver al Protocolo</Text>
            </TouchableOpacity>
            
            <Text style={[styles.formTitle, { color: C.text }]}>
              {accion === 'A' ? 'NUEVO' : accion === 'C' ? 'BUSCAR' : accion === 'M' ? 'EDITAR' : 'BORRAR'} {categoria.toUpperCase()}
            </Text>
            
            <FormularioACME categoria={categoria} accion={accion} />
          </View>
        )}

      </ScrollView>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  main: { flex: 1 },
  container: { padding: 25 },
  categoryTitle: { 
    fontSize: 28, 
    fontWeight: '900', 
    fontStyle: 'italic', 
    marginBottom: 20 
  },
  backBtn: { 
    fontSize: 12, 
    marginBottom: 20, 
    fontWeight: 'bold' 
  },
  acmeGrid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    gap: 15 
  },
  acmeBtn: { 
    width: '47%', 
    paddingVertical: 30, 
    borderWidth: 1.5, // Un poco más grueso para que destaque en fondo claro
    borderRadius: 12, 
    alignItems: 'center',
    // Sombra ligera para modo claro
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  acmeBtnText: { 
    fontWeight: '900', 
    fontSize: 12, 
    letterSpacing: 1 
  },
  formTitle: { 
    fontSize: 20, 
    fontWeight: '800', 
    marginBottom: 20 
  },
});