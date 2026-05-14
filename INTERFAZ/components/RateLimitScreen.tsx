import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  retryAfter: number;
  onDismiss: () => void;
}

export default function RateLimitScreen({ retryAfter, onDismiss }: Props) {
  const [seconds, setSeconds] = useState(retryAfter);

  useEffect(() => {
    if (seconds <= 0) {
      onDismiss();
      return;
    }
    const timer = setTimeout(() => setSeconds(s => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  return (
    <View style={styles.overlay}>
      <Text style={styles.title}>Demasiados intentos</Text>
      <Text style={styles.subtitle}>Espera {seconds} segundos e intenta de nuevo.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: '#0d0d0d',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  title: {
    color: '#ff4444',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
  },
  subtitle: {
    color: '#aaaaaa',
    fontSize: 15,
  },
});