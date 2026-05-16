import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerAlumno from '../../../components/HamburgerAlumno';
import { useAppColorScheme } from '../../../hooks/useAppColorScheme';
const API = 'https://proyectocbtis-production.up.railway.app';

const light = {
  bg:          '#FDFCFB',
  cardBg:      '#FFFFFF',
  cardBorder:  '#E8E4E0',
  cardTitle:   '#2D2D2D',
  cardSub:     '#6B6B6B',
  label:       '#6B6B6B',
  inputBg:     '#FFFFFF',
  inputBorder: '#E8E4E0',
  inputText:   '#292828',
  placeholder: '#B0A8A0',
  btn:         '#69152B',
  btnText:     '#FFFFFF',
};
const dark = {
  bg:          '#000000',
  cardBg:      '#111111',
  cardBorder:  '#222222',
  cardTitle:   '#ffffff',
  cardSub:     '#555555',
  label:       '#aaaaaa',
  inputBg:     '#1a1a1a',
  inputBorder: '#2a2a2a',
  inputText:   '#ffffff',
  placeholder: '#444444',
  btn:         '#9e2323',
  btnText:     '#ffffff',
};

export default function Ajustes() {
  const scheme = useAppColorScheme();
  const C = scheme === 'dark' ? dark : light;

  const params = useLocalSearchParams();
  const nombre           = (Array.isArray(params.nombre)           ? params.nombre[0]           : params.nombre)           || '';
  const apellido_paterno = (Array.isArray(params.apellido_paterno) ? params.apellido_paterno[0] : params.apellido_paterno) || '';
  const apellido_materno = (Array.isArray(params.apellido_materno) ? params.apellido_materno[0] : params.apellido_materno) || '';
  const numControl       = (Array.isArray(params.numControl)       ? params.numControl[0]       : params.numControl)       || '';
  const grupo            = (Array.isArray(params.grupo)            ? params.grupo[0]            : params.grupo)            || '';
  const nombreCompleto   = `${nombre} ${apellido_paterno} ${apellido_materno}`.trim();
  const flatParams = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
  ) as Record<string, string>;

  const [nueva, setNueva]         = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [loading, setLoading]     = useState(false);

  const handleCambiar = async () => {
    if (!nueva || !confirmar) { Alert.alert('Error', 'Completa ambos campos.'); return; }
    if (nueva !== confirmar)  { Alert.alert('Error', 'Las contraseñas no coinciden.'); return; }
    if (nueva.length < 5)     { Alert.alert('Error', 'Mínimo 5 dígitos.'); return; }
    if (!/^\d+$/.test(nueva)) { Alert.alert('Error', 'Solo se permiten números.'); return; }

    setLoading(true);
    try {
      const res = await fetch(`${API}/api/alumno/cambiar_contrasena`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ no_control: numControl, nueva_contrasena: nueva, confirmar_contrasena: confirmar }),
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
    <HamburgerAlumno nombre={nombre} nombreCompleto={nombreCompleto} numControl={numControl} grupo={grupo} params={flatParams}>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor: C.bg }]}>
        <View style={[styles.card, { backgroundColor: C.cardBg, borderColor: C.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: C.cardTitle }]}>🔑 Cambiar contraseña</Text>
          <Text style={[styles.cardSubtitle, { color: C.cardSub }]}>Solo números, mínimo 5 dígitos.</Text>

          <Text style={[styles.label, { color: C.label }]}>Nueva contraseña</Text>
          <TextInput
            style={[styles.input, { backgroundColor: C.inputBg, borderColor: C.inputBorder, color: C.inputText }]}
            placeholder="•••••"
            placeholderTextColor={C.placeholder}
            secureTextEntry
            keyboardType="numeric"
            maxLength={20}
            value={nueva}
            onChangeText={setNueva}
          />

          <Text style={[styles.label, { color: C.label }]}>Confirmar contraseña</Text>
          <TextInput
            style={[styles.input, { backgroundColor: C.inputBg, borderColor: C.inputBorder, color: C.inputText }]}
            placeholder="•••••"
            placeholderTextColor={C.placeholder}
            secureTextEntry
            keyboardType="numeric"
            maxLength={20}
            value={confirmar}
            onChangeText={setConfirmar}
          />

          <TouchableOpacity style={[styles.btn, { backgroundColor: C.btn }]} onPress={handleCambiar} disabled={loading}>
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={[styles.btnText, { color: C.btnText }]}>Guardar contraseña</Text>
            }
          </TouchableOpacity>
        </View>
      </ScrollView>
    </HamburgerAlumno>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20 },
  card: { borderRadius: 14, borderWidth: 1, padding: 20, marginBottom: 20 },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  cardSubtitle: { fontSize: 12, marginBottom: 24 },
  label: { fontSize: 13, marginBottom: 8 },
  input: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 14, fontSize: 18, letterSpacing: 4, marginBottom: 20 },
  btn: { borderRadius: 10, paddingVertical: 15, alignItems: 'center', marginTop: 4 },
  btnText: { fontSize: 15, fontWeight: '700' },
});