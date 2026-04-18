import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // Esto quita la barra superior blanca
      }}
    >
      {/* Esto le dice a Expo que busque el archivo index.tsx */}
      <Stack.Screen name="index" options={{ title: 'Login' }} />
    </Stack>
  );
}