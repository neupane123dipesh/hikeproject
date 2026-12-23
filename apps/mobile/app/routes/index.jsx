import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { DIFFICULTIES } from '@trail-atlas/shared';
import TrailCard from '../../components/TrailCard';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { mobileApi } from '../../services/api';
import { colors } from '../../constants/theme';

export default function RoutesScreen() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [trails, setTrails] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const queryKeyRef = useRef('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    const queryKey = `${debouncedSearch}|${difficulty}`;
    queryKeyRef.current = queryKey;
    setLoading(true);
    setError('');
    mobileApi
      .trails({ search: debouncedSearch, difficulty, page: 1, limit: 10 })
      .then((result) => {
        if (!active) return;
        setTrails(result.items || []);
        setPagination(result.pagination || null);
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
  }, [debouncedSearch, difficulty, reloadKey]);

  async function loadMore() {
    if (loadingMore || !pagination?.hasNext) return;
    const queryKey = queryKeyRef.current;
    const nextPage = (pagination.page || 1) + 1;
    setLoadingMore(true);
    try {
      const result = await mobileApi.trails({
        search: debouncedSearch,
        difficulty,
        page: nextPage,
        limit: 10,
      });
      if (queryKeyRef.current !== queryKey) return;
      setTrails((current) => [...current, ...(result.items || [])]);
      setPagination(result.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  }

  async function refresh() {
    setRefreshing(true);
    try {
      const result = await mobileApi.trails({ search: debouncedSearch, difficulty, page: 1, limit: 10 });
      setTrails(result.items || []);
      setPagination(result.pagination || null);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  }

  const header = (
    <View style={styles.header}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search trails, regions…"
          placeholderTextColor={colors.muted}
          returnKeyType="search"
          autoCorrect={false}
        />
        {search ? (
          <Pressable style={styles.clearButton} onPress={() => setSearch('')}>
            <Text style={styles.clearButtonText}>✕</Text>
          </Pressable>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Pressable
          style={[styles.chip, !difficulty && styles.chipActive]}
          onPress={() => setDifficulty('')}
        >
          <Text style={[styles.chipText, !difficulty && styles.chipTextActive]}>All</Text>
        </Pressable>
        {DIFFICULTIES.map((item) => {
          const active = difficulty === item.value;
          return (
            <Pressable
              key={item.value}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setDifficulty(active ? '' : item.value)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <View style={styles.screen}>
      {header}
      {loading ? (
        <LoadingState label="Loading trails…" />
      ) : error && !trails.length ? (
        <ErrorState message={error} onRetry={() => setReloadKey((value) => value + 1)} />
      ) : (
        <FlatList
          data={trails}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <TrailCard trail={item} />}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.clay} />
          }
          ListEmptyComponent={
            <EmptyState
              title="No trails found"
              message="Try a different search or clear the difficulty filter."
              actionLabel="Clear filters"
              onAction={() => {
                setSearch('');
                setDifficulty('');
              }}
            />
          }
          ListFooterComponent={
            <View style={styles.footer}>
              {error ? <Text style={styles.footerError}>{error}</Text> : null}
              {pagination ? (
                <Text style={styles.footerText}>
                  Showing {trails.length} of {pagination.total} routes
                </Text>
              ) : null}
              {pagination?.hasNext ? (
                <Pressable style={styles.loadMore} onPress={loadMore} disabled={loadingMore}>
                  {loadingMore ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Text style={styles.loadMoreText}>Load more trails</Text>
                  )}
                </Pressable>
              ) : null}
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, paddingVertical: 12, color: colors.ink, fontSize: 15 },
  clearButton: { padding: 6 },
  clearButtonText: { color: colors.muted, fontSize: 14, fontWeight: '700' },
  chips: { gap: 8, paddingVertical: 12, paddingRight: 8 },
  chip: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  chipActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  chipText: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  chipTextActive: { color: colors.white },
  list: { paddingHorizontal: 20, paddingBottom: 48, paddingTop: 4 },
  footer: { alignItems: 'center', gap: 10, paddingVertical: 16 },
  footerText: { color: colors.muted, fontSize: 12 },
  footerError: { color: colors.danger, fontSize: 13, textAlign: 'center' },
  loadMore: {
    backgroundColor: colors.forest,
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 24,
    minWidth: 160,
    alignItems: 'center',
  },
  loadMoreText: { color: colors.white, fontWeight: '800' },
});
