import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Link } from 'expo-router';

export default function RoutesScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>TRAIL DISCOVERY</Text>
      <Text style={styles.title}>Explore routes</Text>
      <Text style={styles.copy}>Route search and filters will appear here.</Text>
      <Link href="/routes/demo-route" asChild>
        <Pressable><Text style={styles.link}>Preview route details →</Text></Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: '#f4f1e8' },
  eyebrow: { color: '#b45f35', fontWeight: '800', letterSpacing: 2 },
  title: { marginTop: 12, color: '#17352b', fontSize: 40, fontWeight: '800' },
  copy: { marginTop: 12, color: '#4d645c', fontSize: 16, lineHeight: 24 },
  link: { marginTop: 24, color: '#9c4e28', fontWeight: '700' },
});
