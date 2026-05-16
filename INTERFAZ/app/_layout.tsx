import { Stack } from 'expo-router';
import { useColorScheme } from 'react-native';
import { ThemeProvider, DarkTheme, DefaultTheme } from '@react-navigation/native';

export default function RootLayout() {
  // Capturamos el tema del sistema (claro u oscuro)
  const colorScheme = useColorScheme();

  return (
    // Envolvemos con ThemeProvider para que la detección sea inmediata en toda la app
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        {/* Tus pantallas intactas */}
        <Stack.Screen name="(tabs)/index" /> 
        <Stack.Screen name="(tabs)/login" />
        <Stack.Screen name="(tabs)/alumno_dashboard" />
        <Stack.Screen name="(tabs)/maestro_dashboard" />
        <Stack.Screen name="(tabs)/logAsistencia" />
      </Stack>
    </ThemeProvider>
  );
}