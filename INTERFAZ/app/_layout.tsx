import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      {/* Esto le dice a la app que busque la carpeta (tabs) al iniciar */}
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}