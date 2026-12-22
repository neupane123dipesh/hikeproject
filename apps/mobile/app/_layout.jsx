import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: '#17352b' }, headerTintColor: '#fff' }}>
      <Stack.Screen name="index" options={{ title: 'TrailAtlas' }} />
      <Stack.Screen name="routes/index" options={{ title: 'Explore Routes' }} />
      <Stack.Screen name="routes/[routeId]" options={{ title: 'Route Details' }} />
    </Stack>
  );
}
