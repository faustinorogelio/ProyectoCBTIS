import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';
import { MenuCategorias } from './MenuCategorias';
import { FormularioACME } from './FormularioACME';
import { Categoria, Accion, AdminParams } from './types';

export default function AdminProtocoloACME() {
  const params = useLocalSearchParams<any>();
  const [categoria, setCategoria] = useState<Categoria>('');
  const [accion, setAccion] = useState<Accion>('');

  const n = String(params.nombre ?? '');
  const ap = `${params.apellido_paterno ?? ''} ${params.apellido_materno ?? ''}`.trim();
  const numEmpleado = String(params.numEmpleado ?? '');

  // Renderizado Condicional
  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} params={params}>
      <ScrollView style={styles.main}>
        
        {/* NIVEL 1: Selección de Categoría */}
        {categoria === '' && <MenuCategorias onSelect={setCategoria} />}

        {/* NIVEL 2: Selección de Acción (ACME) */}
        {categoria !== '' && accion === '' && (
          <View style={styles.container}>
            <TouchableOpacity onPress={() => setCategoria('')}>
              <Text style={styles.backBtn}>← Volver a Categorías</Text>
            </TouchableOpacity>
            <Text style={styles.categoryTitle}>{categoria.toUpperCase()}</Text>
            <View style={styles.acmeGrid}>
              {[
                { id: 'A', label: 'AGREGAR', color: '#4caf7d' },
                { id: 'C', label: 'CONSULTAR', color: '#3498db' },
                { id: 'M', label: 'MODIFICAR', color: '#f0b429' },
                { id: 'E', label: 'ELIMINAR', color: '#e05555' },
              ].map((btn) => (
                <TouchableOpacity 
                  key={btn.id} 
                  style={[styles.acmeBtn, { borderColor: btn.color }]} 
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
              <Text style={styles.backBtn}>← Volver al Protocolo</Text>
            </TouchableOpacity>
            <Text style={styles.formTitle}>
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
  main: { flex: 1, backgroundColor: '#000' },
  container: { padding: 25 },
  categoryTitle: { color: '#fff', fontSize: 28, fontWeight: '900', fontStyle: 'italic', marginBottom: 20 },
  backBtn: { color: '#9e2323', fontSize: 12, marginBottom: 20, fontWeight: 'bold' },
  acmeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 15 },
  acmeBtn: { width: '47%', paddingVertical: 30, borderWidth: 1, borderRadius: 12, alignItems: 'center' },
  acmeBtnText: { fontWeight: '900', fontSize: 12, letterSpacing: 1 },
  formTitle: { color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 20 },
});