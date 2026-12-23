import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useAuth } from '../hooks/useAuth';
import { colors } from '../constants/theme';

export default function LoginScreen() {
  const { user, loading, login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && user) router.replace('/dashboard');
  }, [loading, user, router]);

  async function submit() {
    if (busy) return;
    setError('');
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.replace('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>Welcome back</Text>
        <Text style={styles.title}>Sign in to TrailAtlas</Text>
        <Text style={styles.copy}>Save routes, log hikes, and keep your trail plans in one place.</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.form}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
          />
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Your password"
            placeholderTextColor={colors.muted}
            secureTextEntry
            textContentType="password"
            onSubmitEditing={submit}
          />
          <Pressable style={styles.button} onPress={submit} disabled={busy}>
            <Text style={styles.buttonText}>{busy ? 'Signing in…' : 'Sign in'}</Text>
          </Pressable>
        </View>

        <Text style={styles.footer}>
          New to TrailAtlas?{' '}
          <Link href="/register" style={styles.link}>
            Create an account
          </Link>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 24, paddingBottom: 48 },
  eyebrow: { color: colors.clay, fontWeight: '800', letterSpacing: 1.5, fontSize: 11, textTransform: 'uppercase' },
  title: { marginTop: 10, color: colors.forest, fontSize: 32, lineHeight: 37, fontWeight: '800' },
  copy: { marginTop: 8, color: colors.muted, fontSize: 15, lineHeight: 23 },
  error: {
    marginTop: 18,
    backgroundColor: '#fbe9e7',
    color: colors.danger,
    padding: 12,
    borderRadius: 12,
    fontSize: 14,
    fontWeight: '600',
  },
  form: { marginTop: 24, gap: 8 },
  label: { color: colors.ink, fontSize: 13, fontWeight: '700', marginTop: 8 },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    color: colors.ink,
    fontSize: 15,
  },
  button: {
    marginTop: 20,
    backgroundColor: colors.forest,
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
  },
  buttonText: { color: colors.white, fontWeight: '800', fontSize: 15 },
  footer: { marginTop: 24, color: colors.muted, fontSize: 14, textAlign: 'center' },
  link: { color: colors.clayDark, fontWeight: '800' },
});
