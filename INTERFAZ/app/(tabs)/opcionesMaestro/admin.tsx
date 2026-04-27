import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

export default function AdminProtocoloACME() {
  const params = useLocalSearchParams();
  
  // Estados de navegación interna
  const [categoria, setCategoria] = useState<'' | 'Alumnos' | 'Maestros' | 'Grupos'>('');
  const [accion, setAccion] = useState<'' | 'A' | 'C' | 'M' | 'E'>('');

  // Datos para el Hamburger
  const n = String(params.nombre ?? '');
  const ap = `${params.apellido_paterno ?? ''} ${params.apellido_materno ?? ''}`.trim();
  const numEmpleado = String(params.numEmpleado ?? '');

  const resetProceso = () => {
    setCategoria('');
    setAccion('');
  };

  // Renderiza el menú principal de categorías
  if (categoria === '') {
    return (
      <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} params={params}>
        <View style={styles.container}>
          <Text style={styles.mainTitle}>PANEL ADMINISTRATIVO</Text>
          <Text style={styles.subtitle}>Seleccione una entidad para gestionar:</Text>
          
          {['Alumnos', 'Maestros', 'Grupos'].map((item) => (
            <TouchableOpacity 
              key={item} 
              style={styles.menuCard} 
              onPress={() => setCategoria(item as any)}
            >
              <Text style={styles.menuCardText}>{item.toUpperCase()}</Text>
              <Text style={styles.menuCardArrow}>→</Text>
            </TouchableOpacity>
          ))}
        </View>
      </HamburgerMaestro>
    );
  }

  // Renderiza el protocolo ACME para la categoría seleccionada
  if (accion === '') {
    return (
      <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} params={params}>
        <View style={styles.container}>
          <TouchableOpacity onPress={() => setCategoria('')}>
            <Text style={styles.backBtn}>← Volver a Categorías</Text>
          </TouchableOpacity>
          
          <Text style={styles.categoryTitle}>{categoria.toUpperCase()}</Text>
          <Text style={styles.subtitle}>Protocolo ACME - Seleccione acción:</Text>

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
                onPress={() => setAccion(btn.id as any)}
              >
                <Text style={[styles.acmeBtnText, { color: btn.color }]}>{btn.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </HamburgerMaestro>
    );
  }

  // Renderiza el formulario final según Categoria + Acción
  return (
    <HamburgerMaestro n={n} ap={ap} numEmpleado={numEmpleado} params={params}>
      <ScrollView contentContainerStyle={styles.container}>
        <TouchableOpacity onPress={() => setAccion('')}>
          <Text style={styles.backBtn}>← Volver al Protocolo</Text>
        </TouchableOpacity>

        <Text style={styles.formTitle}>{accion === 'A' ? 'NUEVO' : accion === 'C' ? 'BUSCAR' : accion === 'M' ? 'EDITAR' : 'BORRAR'} {categoria.slice(0, -1).toUpperCase()}</Text>
        
        <View style={styles.formCard}>
           {/* Aquí irán los inputs específicos según la combinación (Ej: Alumnos + A) */}
           <Text style={styles.placeholderText}>Formulario para {categoria} - Acción {accion}</Text>
           <TextInput style={styles.input} placeholder="Identificador / No. Control" placeholderTextColor="#444" />
           
           <TouchableOpacity 
            style={styles.submitBtn} 
            onPress={() => Alert.alert("Procesando", `Ejecutando acción ${accion} en ${categoria}`)}
           >
             <Text style={styles.submitBtnText}>EJECUTAR OPERACIÓN</Text>
           </TouchableOpacity>
        </View>
      </ScrollView>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 25 },
  mainTitle: { color: '#9e2323', fontSize: 24, fontWeight: '900', letterSpacing: 2, marginBottom: 5 },
  categoryTitle: { color: '#fff', fontSize: 28, fontWeight: '900', fontStyle: 'italic', marginBottom: 5 },
  subtitle: { color: '#555', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 30 },
  menuCard: { 
    backgroundColor: '#0a0a0a', 
    borderWidth: 1, 
    borderColor: '#1a1a1a', 
    padding: 20, 
    borderRadius: 12, 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    marginBottom: 15 
  },
  menuCardText: { color: '#fff', fontWeight: '700', letterSpacing: 2 },
  menuCardArrow: { color: '#9e2323', fontWeight: '900' },
  backBtn: { color: '#9e2323', fontSize: 12, marginBottom: 20, fontWeight: 'bold' },
  acmeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 15 },
  acmeBtn: { width: '47%', paddingVertical: 30, borderWidth: 1, borderRadius: 12, alignItems: 'center' },
  acmeBtnText: { fontWeight: '900', fontSize: 12, letterSpacing: 1 },
  formTitle: { color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 20 },
  formCard: { backgroundColor: '#0a0a0a', padding: 20, borderRadius: 15, borderWidth: 1, borderColor: '#111' },
  placeholderText: { color: '#444', marginBottom: 20, textAlign: 'center' },
  input: { backgroundColor: '#000', color: '#fff', padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#222', marginBottom: 20 },
  submitBtn: { backgroundColor: '#9e2323', padding: 18, borderRadius: 8, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontWeight: '900', letterSpacing: 2 },
});