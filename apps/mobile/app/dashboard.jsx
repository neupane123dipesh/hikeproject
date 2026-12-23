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
import {
  formatDate,
  formatDistance,
  formatElevation,
  formatSeconds,
  initials,
} from '@trail-atlas/shared';
import TrailCard from '../components/TrailCard';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useAuth } from '../hooks/useAuth';
import { mobileApi } from '../services/api';
import { colors } from '../constants/theme';

export default function DashboardScreen() {
  const { user, loading: authLoading, logout } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setError('');
    const [favourites, activities, myTrails] = await Promise.all([
      mobileApi.favourites(),
      mobileApi.activities(),
      mobileApi.myTrails(),
    ]);
    setData({
      favourites: favourites.items || [],
      activities: activities.items || [],
      summary: activities.summary || {},
      myTrails: myTrails.items || [],
    });
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    load()
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, load, reloadKey]);

  async function refresh() {
    setRefreshing(true);
    try {
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  }

  if (authLoading) return <LoadingState label="Checking your session…" />;

  if (!user) {
    return (
      <View style={styles.signedOut}>
        <Text style={styles.title}>Your trail dashboard</Text>
        <Text style={styles.copy}>
          Sign in to save routes, log hikes, and keep track of your elevation gain.
        </Text>
        <View style={styles.signedOutActions}>
          <Link href="/login" asChild>
            <Pressable style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Sign in</Text>
            </Pressable>
          </Link>
          <Link href="/register" asChild>
            <Pressable style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Create account</Text>
            </Pressable>
          </Link>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.clay} />
      }
    >
      <View style={styles.greeting}>
        <Text style={styles.eyebrow}>Your trail log</Text>
        <Text style={styles.title}>Namaste, {user.name.split(' ')[0]}.</Text>
        <Text style={styles.copy}>Here is how your hiking season is shaping up.</Text>
      </View>

      {loading ? (
        <LoadingState label="Gathering your stats…" />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={() => setReloadKey((value) => value + 1)} />
      ) : data ? (
        <>
          <View style={styles.statsGrid}>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{data.summary.count ?? 0}</Text>
              <Text style={styles.statLabel}>Hikes logged</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{formatDistance(data.summary.distanceKm ?? 0)}</Text>
              <Text style={styles.statLabel}>Distance</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>
                {formatElevation(data.summary.elevationGainM ?? 0)}
              </Text>
              <Text style={styles.statLabel}>Elevation gain</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{data.favourites.length}</Text>
              <Text style={styles.statLabel}>Saved routes</Text>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Saved trails</Text>
            <Link href="/routes" style={styles.sectionLink}>
              Explore more →
            </Link>
          </View>
          {data.favourites.length ? (
            data.favourites.map((favourite) => (
              <TrailCard key={favourite._id} trail={favourite.trail} />
            ))
          ) : (
            <EmptyState
              title="No saved trails yet"
              message="Tap the save button on any route to keep it handy here."
            />
          )}

          <Text style={styles.sectionTitle}>Recent hikes</Text>
          {data.activities.length ? (
            <View style={styles.activityList}>
              {data.activities.slice(0, 5).map((activity) => (
                <View key={activity._id} style={styles.activityRow}>
                  <View style={styles.activityMain}>
                    <Text style={styles.activityTitle}>{activity.title}</Text>
                    <Text style={styles.activityMeta}>
                      {formatDate(activity.startedAt)}
                      {activity.trail?.name ? ` · ${activity.trail.name}` : ''}
                    </Text>
                  </View>
                  <View style={styles.activityStats}>
                    {activity.distanceKm ? (
                      <Text style={styles.activityStat}>{formatDistance(activity.distanceKm)}</Text>
                    ) : null}
                    {activity.durationSeconds ? (
                      <Text style={styles.activityStat}>{formatSeconds(activity.durationSeconds)}</Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.copy}>
              No hikes logged yet. Add them from the web dashboard to see your stats here.
            </Text>
          )}

          {data.myTrails.length ? (
            <>
              <Text style={styles.sectionTitle}>Trails you shared</Text>
              {data.myTrails.map((trail) => (
                <TrailCard key={trail._id} trail={trail} />
              ))}
            </>
          ) : null}

          <Pressable
            style={styles.signOutButton}
            onPress={async () => {
              await logout();
            }}
          >
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 20, paddingBottom: 48 },
  signedOut: { flex: 1, backgroundColor: colors.cream, padding: 24, justifyContent: 'center' },
  greeting: { marginBottom: 20 },
  eyebrow: { color: colors.clay, fontWeight: '800', letterSpacing: 1.5, fontSize: 11, textTransform: 'uppercase' },
  title: { marginTop: 8, color: colors.forest, fontSize: 30, lineHeight: 35, fontWeight: '800' },
  copy: { marginTop: 8, color: colors.muted, fontSize: 15, lineHeight: 23 },
  signedOutActions: { flexDirection: 'row', gap: 10, marginTop: 22 },
  primaryButton: {
    backgroundColor: colors.forest,
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 22,
  },
  primaryButtonText: { color: colors.white, fontWeight: '800' },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.forest,
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 22,
  },
  secondaryButtonText: { color: colors.forest, fontWeight: '800' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  statCell: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
  },
  statValue: { color: colors.forest, fontSize: 20, fontWeight: '800' },
  statLabel: { marginTop: 3, color: colors.muted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 12,
  },
  sectionTitle: { color: colors.forest, fontSize: 20, fontWeight: '800', marginTop: 20, marginBottom: 12 },
  sectionLink: { color: colors.clayDark, fontWeight: '700', fontSize: 13 },
  activityList: { gap: 10 },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 14,
  },
  activityMain: { flex: 1 },
  activityTitle: { color: colors.ink, fontWeight: '700', fontSize: 15 },
  activityMeta: { color: colors.muted, fontSize: 12, marginTop: 3 },
  activityStats: { alignItems: 'flex-end' },
  activityStat: { color: colors.forest, fontWeight: '700', fontSize: 12 },
  signOutButton: {
    marginTop: 28,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  signOutText: { color: colors.muted, fontWeight: '700' },
});
