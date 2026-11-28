import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';

import { OwlMark, RoofLine } from '@/components/Owl';
import { Button, Card, ErrorText, Input, Screen, Txt, useFeature } from '@/components/ui';
import { Brand, DisplayHeavy, Radius } from '@/constants/theme';
import { APP_REVIEW_EMAIL } from '@/constants/review';
import { t } from '@/i18n';
import { userMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { schemas } from '@/lib/validation';

/**
 * Passwordless sign-in with a one-time *code* (not a magic link): nothing
 * secret ever travels through a URL / deep link that another app could
 * intercept. Codes are 8 digits, expire after 15 min and are rate limited by
 * Supabase Auth (+ CAPTCHA on hosted projects).
 *
 * The one exception is Apple's App Review account, which signs in with a
 * password because reviewers cannot read an inbox (see constants/review.ts).
 */
export default function SignIn() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'password'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const link = useFeature();

  async function sendCode() {
    setError(null);
    const parsed = schemas.email.safeParse(email.trim().toLowerCase());
    if (!parsed.success) return setError(t.auth.invalidEmail);
    if (parsed.data === APP_REVIEW_EMAIL) return setStep('password');
    setBusy(true);
    const { error: e } = await supabase.auth.signInWithOtp({
      email: parsed.data,
      options: { shouldCreateUser: true },
    });
    setBusy(false);
    // Same UI either way: do not reveal whether an account exists.
    if (e && e.status === 429) return setError(t.errors.tooMany);
    if (e && e.status && e.status >= 500) return setError(userMessage(e));
    setStep('code');
  }

  async function verify() {
    setError(null);
    const parsed = schemas.otp.safeParse(code.trim());
    if (!parsed.success) return setError(t.auth.invalidCode);
    setBusy(true);
    const { error: e } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: parsed.data,
      type: 'email',
    });
    setBusy(false);
    if (e) setError(e.status === 429 ? t.errors.tooMany : t.auth.invalidCode);
    // on success AuthProvider receives SIGNED_IN and the router moves on
  }

  async function signInWithPassword() {
    setError(null);
    const parsed = schemas.password.safeParse(password);
    if (!parsed.success) return setError(t.auth.invalidPassword);
    setBusy(true);
    const { error: e } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: parsed.data,
    });
    setBusy(false);
    if (e) setError(e.status === 429 ? t.errors.tooMany : t.auth.invalidPassword);
  }

  function reset() {
    setStep('email');
    setCode('');
    setPassword('');
    setError(null);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['top', 'bottom']}>
        <View style={{ marginTop: 24, backgroundColor: Brand.night, borderRadius: Radius.lg, padding: 24, gap: 10 }}>
          <OwlMark size={72} label={t.appName} />
          <Text role="heading" style={{ fontFamily: DisplayHeavy, fontSize: 40, lineHeight: 46, letterSpacing: -1, color: '#FFFFFF' }}>
            {t.appName}
          </Text>
          <RoofLine width={56} />
          <Text style={{ color: '#E4E8F0', fontSize: 17, lineHeight: 24 }}>{t.auth.tagline}</Text>
        </View>
        <Txt variant="heading">{t.auth.title}</Txt>

        <Card>
          {step === 'email' ? (
            <>
              <Input
                label={t.auth.email}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                textContentType="emailAddress"
                maxLength={254}
                onSubmitEditing={sendCode}
              />
              <ErrorText message={error} />
              <Button title={t.auth.sendCode} onPress={sendCode} loading={busy} />
            </>
          ) : step === 'password' ? (
            <>
              <Input
                label={t.auth.password}
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
                autoComplete="current-password"
                textContentType="password"
                secureTextEntry
                maxLength={72}
                onSubmitEditing={signInWithPassword}
              />
              <ErrorText message={error} />
              <Button title={t.auth.verify} onPress={signInWithPassword} loading={busy} />
              <Button title={t.auth.changeEmail} variant="ghost" onPress={reset} />
            </>
          ) : (
            <>
              <Txt>{t.auth.codeSent(email.trim())}</Txt>
              <Input
                label={t.auth.code}
                value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                maxLength={10}
                onSubmitEditing={verify}
              />
              <ErrorText message={error} />
              <Button title={t.auth.verify} onPress={verify} loading={busy} />
              <Button title={t.auth.changeEmail} variant="ghost" onPress={reset} />
            </>
          )}
        </Card>

        <Txt variant="small">{t.auth.privacy}</Txt>
        <Link href="/personvern" style={{ color: link.fg, fontWeight: '600' }}>
          {t.auth.privacyLink}
        </Link>
      </Screen>
    </KeyboardAvoidingView>
  );
}
