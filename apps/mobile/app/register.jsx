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

export default function RegisterScreen() {
  const { user, loading, register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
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
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      await register(name.trim(), email.trim(), password);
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
        <Text style={styles.eyebrow}>Join the community</Text>
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.copy}>Start saving trails and logging your hikes in minutes.</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.form}>
          <Text style={styles.label}>Full name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Maya Gurung"
            placeholderTextColor={colors.muted}
            autoCapitalize="words"
            textContentType="name"
          />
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
            placeholder="At least 8 characters"
            placeholderTextColor={colors.muted}
            secureTextEntry
            textContentType="newPassword"
            onSubmitEditing={submit}
          />
          <Pressable style={styles.button} onPress={submit} disabled={busy}>
            <Text style={styles.buttonText}>{busy ? 'Creating account…' : 'Create account'}</Text>
          </Pressable>
        </View>

        <Text style={styles.footer}>
          Already have an account?{' '}
          <Link href="/login" style={styles.link}>
            Sign in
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
