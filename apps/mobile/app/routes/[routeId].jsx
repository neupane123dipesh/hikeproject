import { View, Text, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

export default function RouteDetailsScreen() {
  const { routeId } = useLocalSearchParams();

  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>ROUTE PREVIEW</Text>
      <Text style={styles.title}>{routeId}</Text>
      <Text style={styles.copy}>Distance, elevation, difficulty, duration, and GPS data will appear here.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: '#f4f1e8' },
  eyebrow: { color: '#b45f35', fontWeight: '800', letterSpacing: 2 },
  title: { marginTop: 12, color: '#17352b', fontSize: 40, fontWeight: '800' },
  copy: { marginTop: 12, color: '#4d645c', fontSize: 16, lineHeight: 24 },
});
