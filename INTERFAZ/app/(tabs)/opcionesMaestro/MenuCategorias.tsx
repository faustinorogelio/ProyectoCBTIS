import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Categoria } from './types';

interface Props {
  onSelect: (cat: Categoria) => void;
}

export const MenuCategorias = ({ onSelect }: Props) => (
  <View style={styles.container}>
    <Text style={styles.mainTitle}>PANEL ADMINISTRATIVO</Text>
    <Text style={styles.subtitle}>Seleccione una entidad para gestionar:</Text>
    
    {['Alumnos', 'Maestros', 'Grupos'].map((item) => (
      <TouchableOpacity 
        key={item} 
        style={styles.menuCard} 
        onPress={() => onSelect(item as Categoria)}
      >
        <Text style={styles.menuCardText}>{item.toUpperCase()}</Text>
        <Text style={styles.menuCardArrow}>→</Text>
      </TouchableOpacity>
    ))}
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 25 },
  mainTitle: { color: '#9e2323', fontSize: 24, fontWeight: '900', letterSpacing: 2, marginBottom: 5 },
  subtitle: { color: '#555', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 30 },
  menuCard: { backgroundColor: '#0a0a0a', borderWidth: 1, borderColor: '#1a1a1a', padding: 20, borderRadius: 12, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  menuCardText: { color: '#fff', fontWeight: '700', letterSpacing: 2 },
  menuCardArrow: { color: '#9e2323', fontWeight: '900' },
});