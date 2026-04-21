// app/_layout.tsx
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* El orden aquí define la prioridad de las rutas */}
      <Stack.Screen name="index" /> 
      <Stack.Screen name="login" />
      <Stack.Screen name="alumno_dashboard" />
      <Stack.Screen name="maestro_dashboard" />
    </Stack>
  );
}