// ============================================================
// opcionesMaestro/Ajustes.tsx (DARK/LIGHT MODE)
// ============================================================
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator,
   // Añadido para detectar el tema
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';
import { useAppColorScheme } from '../../../hooks/useAppColorScheme';
const API = 'https://proyectocbtis-production.up.railway.app';

// ─── DEFINICIÓN DE PALETAS ───────────────────────────────────
const light = {
  bg:           '#FDFCFB',
  card:         '#FFFFFF',
  cardBorder:   '#E8E4E0',
  accent:       '#69152B', // Guinda institucional
  text:         '#2D2D2D',
  textMuted:    '#6B6B6B',
  inputBg:      '#F0EDEB',
  inputBorder:  '#D4C8C0',
  inputText:    '#2D2D2D',
  placeholder:  '#A0A0A0',
};

const dark = {
  bg:           '#0a0a0a',
  card:         '#0d0d0d',
  cardBorder:   '#1a1a1a',
  accent:       '#9e2323', // Rojo vibrante
  text:         '#FFFFFF',
  textMuted:    '#555555',
  inputBg:      '#1a1a1a',
  inputBorder:  '#2a2a2a',
  inputText:    '#FFFFFF',
  placeholder:  '#444444',
};

export default function AjustesMaestro() {
  const params = useLocalSearchParams();
  const scheme = useAppColorScheme();
  const C = scheme === 'dark' ? dark : light;

  // Limpieza de params
  const numEmpleado = (Array.isArray(params.numEmpleado) ? params.numEmpleado[0] : params.numEmpleado) || '';
  const nombre      = (Array.isArray(params.nombre)      ? params.nombre[0]      : params.nombre)      || '';
  const apellido    = (Array.isArray(params.apellido)    ? params.apellido[0]    : params.apellido)    || '';
  const materia     = (Array.isArray(params.materia)     ? params.materia[0]     : params.materia)     || '';

  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
  ) as Record<string, string>;

  const [nueva, setNueva]         = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [loading, setLoading]     = useState(false);

  const handleCambiar = async () => {
    if (!nueva || !confirmar) {
      Alert.alert('Error', 'Completa ambos campos.');
      return;
    }
    if (nueva !== confirmar) {
      Alert.alert('Error', 'Las contraseñas no coinciden.');
      return;
    }
    if (nueva.length < 5) {
      Alert.alert('Error', 'Mínimo 5 dígitos.');
      return;
    }
    if (!/^\d+$/.test(nueva)) {
      Alert.alert('Error', 'Solo se permiten números.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API}/api/maestro/cambiar_contrasena`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          no_maestro:           numEmpleado,
          nueva_contrasena:     nueva,
          confirmar_contrasena: confirmar,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        Alert.alert('✅ Listo', 'Tu contraseña fue actualizada correctamente.');
        setNueva('');
        setConfirmar('');
      } else {
        Alert.alert('Error', data.mensaje || 'No se pudo actualizar.');
      }
    } catch {
      Alert.alert('Error', 'No se pudo conectar al servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <HamburgerMaestro
      n={nombre}
      ap={apellido}
      numEmpleado={numEmpleado}
      materia={materia}
      params={flatParams}
    >
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>

        {/* Sección: Cambiar contraseña */}
        <View style={[styles.card, { backgroundColor: C.card, borderColor: C.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: C.text }]}>🔑 Cambiar contraseña</Text>
          <Text style={[styles.cardSubtitle, { color: C.textMuted }]}>Solo números, mínimo 5 dígitos.</Text>

          <Text style={[styles.label, { color: C.textMuted }]}>Nueva contraseña</Text>
          <TextInput
            style={[
              styles.input, 
              { backgroundColor: C.inputBg, borderColor: C.inputBorder, color: C.inputText }
            ]}
            placeholder="•••••"
            placeholderTextColor={C.placeholder}
            secureTextEntry
            keyboardType="numeric"
            maxLength={20}
            value={nueva}
            onChangeText={setNueva}
          />

          <Text style={[styles.label, { color: C.textMuted }]}>Confirmar contraseña</Text>
          <TextInput
            style={[
              styles.input, 
              { backgroundColor: C.inputBg, borderColor: C.inputBorder, color: C.inputText }
            ]}
            placeholder="•••••"
            placeholderTextColor={C.placeholder}
            secureTextEntry
            keyboardType="numeric"
            maxLength={20}
            value={confirmar}
            onChangeText={setConfirmar}
          />

          <TouchableOpacity 
            style={[styles.btn, { backgroundColor: C.accent }]} 
            onPress={handleCambiar} 
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.btnText}>Guardar contraseña</Text>
            }
          </TouchableOpacity>
        </View>

      </ScrollView>
    </HamburgerMaestro>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 20,
    marginBottom: 20,
    // Sombra para modo claro
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 12,
    marginBottom: 24,
  },
  label: {
    fontSize: 13,
    marginBottom: 8,
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    letterSpacing: 4,
    marginBottom: 20,
  },
  btn: {
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  btnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
});