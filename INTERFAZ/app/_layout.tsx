import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Agregamos el prefijo del grupo (tabs) que Railway y Expo detectan */}
      <Stack.Screen name="(tabs)/index" /> 
      <Stack.Screen name="(tabs)/login" />
      <Stack.Screen name="(tabs)/alumno_dashboard" />
      <Stack.Screen name="(tabs)/maestro_dashboard" />
      <Stack.Screen name="(tabs)/logAsistencia" />
    </Stack>
  );
}