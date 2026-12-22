import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Link } from 'expo-router';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>NEPAL & BEYOND</Text>
      <Text style={styles.title}>Find your next trail.</Text>
      <Link href="/routes" asChild>
        <Pressable style={styles.button}><Text style={styles.buttonText}>Explore routes</Text></Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#f4f1e8' },
  eyebrow: { color: '#b45f35', fontWeight: '800', letterSpacing: 2 },
  title: { marginTop: 12, marginBottom: 28, color: '#17352b', fontSize: 48, lineHeight: 52, fontWeight: '800' },
  button: { alignSelf: 'flex-start', backgroundColor: '#17352b', borderRadius: 999, paddingVertical: 14, paddingHorizontal: 20 },
  buttonText: { color: '#fff', fontWeight: '700' },
});
