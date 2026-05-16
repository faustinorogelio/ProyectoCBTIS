import { useColorScheme as useRNColorScheme } from 'react-native';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

// Detecta el tema ANTES de renderizar para evitar parpadeo
// Solo en web — en móvil nativo no hace nada
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const temaInicial = window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
  document.documentElement.setAttribute('data-theme', temaInicial);
}

export function useAppColorScheme() {
  const rnScheme = useRNColorScheme();

  // Lee el tema ya calculado para evitar el parpadeo
  const [scheme, setScheme] = useState<'light' | 'dark'>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      // Primero intenta leer el atributo que pusimos antes de renderizar
      const attr = document.documentElement.getAttribute('data-theme');
      if (attr === 'dark' || attr === 'light') return attr;
      // Si no existe el atributo, detecta directo
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    // En móvil nativo usa el hook normal de React Native
    return rnScheme ?? 'light';
  });

  useEffect(() => {
    if (Platform.OS !== 'web') {
      // En móvil nativo actualiza cuando cambia el tema del sistema
      setScheme(rnScheme ?? 'light');
      return;
    }

    // En web escucha cambios del tema del sistema en tiempo real
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => {
      const nuevoTema = e.matches ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', nuevoTema);
      setScheme(nuevoTema);
    };
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [rnScheme]);

  return scheme;
}