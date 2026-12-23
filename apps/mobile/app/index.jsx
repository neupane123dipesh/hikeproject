import { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Link } from 'expo-router';
import TrailCard from '../components/TrailCard';
import { ErrorState, LoadingState } from '../components/States';
import { useAuth } from '../hooks/useAuth';
import { mobileApi } from '../services/api';
import { colors } from '../constants/theme';

export default function HomeScreen() {
  const { user } = useAuth();
  const [trails, setTrails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const result = await mobileApi.featured();
      setTrails(result.items || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    let active = true;
    mobileApi
      .featured()
      .then((result) => {
        if (active) setTrails(result.items || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.clay} />
      }
    >
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Nepal &amp; beyond</Text>
        <Text style={styles.title}>Find your next trail.</Text>
        <Text style={styles.copy}>
          Curated routes, honest difficulty ratings, and field notes from the Himalaya and beyond.
        </Text>
        <View style={styles.actions}>
          <Link href="/routes" asChild>
            <Pressable style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Explore routes</Text>
            </Pressable>
          </Link>
          <Link href={user ? '/dashboard' : '/login'} asChild>
            <Pressable style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>
                {user ? 'Your dashboard' : 'Sign in'}
              </Text>
            </Pressable>
          </Link>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Featured routes</Text>
      {loading ? (
        <LoadingState label="Finding the best trails…" />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setLoading(true);
            load().finally(() => setLoading(false));
          }}
        />
      ) : trails.length ? (
        trails.map((trail) => <TrailCard key={trail._id} trail={trail} />)
      ) : (
        <Text style={styles.copy}>No featured routes yet. Explore all routes to get started.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 20, paddingBottom: 48 },
  hero: {
    backgroundColor: colors.forest,
    borderRadius: 24,
    padding: 24,
    marginBottom: 28,
  },
  eyebrow: {
    color: '#e8b18f',
    fontWeight: '800',
    letterSpacing: 2,
    fontSize: 11,
    textTransform: 'uppercase',
  },
  title: {
    marginTop: 12,
    color: colors.white,
    fontSize: 38,
    lineHeight: 42,
    fontWeight: '800',
  },
  copy: { marginTop: 12, color: '#cfdad4', fontSize: 15, lineHeight: 23 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 22 },
  primaryButton: {
    backgroundColor: colors.clay,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 999,
  },
  primaryButtonText: { color: colors.white, fontWeight: '800' },
  secondaryButton: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 999,
  },
  secondaryButtonText: { color: colors.white, fontWeight: '700' },
  sectionTitle: {
    color: colors.forest,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 14,
  },
});
