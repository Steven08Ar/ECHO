import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SessionProvider } from '../session';
import { colors } from '../ui';

export default function Layout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerTintColor: colors.primary }}>
        <Stack.Screen name="index" options={{ title: 'ECHO' }} />
        <Stack.Screen name="scan" options={{ title: 'Escanear QR' }} />
        <Stack.Screen name="login" options={{ title: 'Iniciar sesión' }} />
        <Stack.Screen name="o/[codigo]" options={{ title: 'Objeto' }} />
      </Stack>
    </SessionProvider>
  );
}
