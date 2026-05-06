// ============================================================
// opcionesMaestro/Ajustes.tsx
// ============================================================
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import HamburgerMaestro from '../../../components/HamburgerMaestro';

const API = 'https://proyectocbtis-production.up.railway.app';

export default function AjustesMaestro() {
  const params      = useLocalSearchParams();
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
      <ScrollView contentContainerStyle={styles.container}>

        {/* Sección: Cambiar contraseña */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🔑 Cambiar contraseña</Text>
          <Text style={styles.cardSubtitle}>Solo números, mínimo 5 dígitos.</Text>

          <Text style={styles.label}>Nueva contraseña</Text>
          <TextInput
            style={styles.input}
            placeholder="•••••"
            placeholderTextColor="#444"
            secureTextEntry
            keyboardType="numeric"
            maxLength={20}
            value={nueva}
            onChangeText={setNueva}
          />

          <Text style={styles.label}>Confirmar contraseña</Text>
          <TextInput
            style={styles.input}
            placeholder="•••••"
            placeholderTextColor="#444"
            secureTextEntry
            keyboardType="numeric"
            maxLength={20}
            value={confirmar}
            onChangeText={setConfirmar}
          />

          <TouchableOpacity style={styles.btn} onPress={handleCambiar} disabled={loading}>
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
    backgroundColor: '#0a0a0a',
    padding: 20,
  },
  card: {
    backgroundColor: '#0d0d0d',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    padding: 20,
    marginBottom: 20,
  },
  cardTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardSubtitle: {
    color: '#555',
    fontSize: 12,
    marginBottom: 24,
  },
  label: {
    color: '#aaa',
    fontSize: 13,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1a1a1a',
    color: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    letterSpacing: 4,
    marginBottom: 20,
  },
  btn: {
    backgroundColor: '#9e2323',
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
