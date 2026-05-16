import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, } from 'react-native';
import { Categoria } from './types';
import { useAppColorScheme } from '../../../hooks/useAppColorScheme';
// --- PALETAS DE COLORES ---
const themes = {
  light: {
    bg:              '#FDFCFB',
    card:            '#FFFFFF',
    cardBorder:      '#E8E4E0',
    accent:          '#69152B', // Color vino de tu paleta
    text:            '#2D2D2D',
    textMuted:       '#6B6B6B',
  },
  dark: {
    bg:              '#000000',
    card:            '#0a0a0a',
    cardBorder:      '#1a1a1a',
    accent:          '#9e2323', // Rojo original
    text:            '#ffffff',
    textMuted:       '#555',
  }
};

interface Props {
  onSelect: (cat: Categoria) => void;
}

export const MenuCategorias = ({ onSelect }: Props) => {
  const colorScheme = useAppColorScheme();
  const colors = themes[colorScheme === 'dark' ? 'dark' : 'light'];

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <Text style={[styles.mainTitle, { color: colors.accent }]}>
        PANEL ADMINISTRATIVO
      </Text>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>
        Seleccione una entidad para gestionar:
      </Text>
      
      {['Alumnos', 'Maestros', 'Grupos'].map((item) => (
        <TouchableOpacity 
          key={item} 
          style={[
            styles.menuCard, 
            { 
              backgroundColor: colors.card, 
              borderColor: colors.cardBorder 
            }
          ]} 
          onPress={() => onSelect(item as Categoria)}
        >
          <Text style={[styles.menuCardText, { color: colors.text }]}>
            {item.toUpperCase()}
          </Text>
          <Text style={[styles.menuCardArrow, { color: colors.accent }]}>→</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    padding: 25 
  },
  mainTitle: { 
    fontSize: 24, 
    fontWeight: '900', 
    letterSpacing: 2, 
    marginBottom: 5 
  },
  subtitle: { 
    fontSize: 12, 
    textTransform: 'uppercase', 
    letterSpacing: 1, 
    marginBottom: 30 
  },
  menuCard: { 
    borderWidth: 1, 
    padding: 20, 
    borderRadius: 12, 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    marginBottom: 15,
    // Sombra ligera para el modo claro
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3.84,
    elevation: 2,
  },
  menuCardText: { 
    fontWeight: '700', 
    letterSpacing: 2 
  },
  menuCardArrow: { 
    fontWeight: '900' 
  },
});