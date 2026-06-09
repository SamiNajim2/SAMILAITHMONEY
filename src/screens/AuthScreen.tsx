import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeIn,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useAuthStore } from '../store/authStore';
import { colors, gradients, spacing, typography, borderRadius } from '../theme';

export default function AuthScreen() {
  const { signIn, signUp, isLoading } = useAuthStore();

  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [verifyMessage, setVerifyMessage] = useState('');

  const tabAnim = useSharedValue(0); // 0 = signin, 1 = signup
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const switchToTab = useCallback((tab: 'signin' | 'signup') => {
    setActiveTab(tab);
    setError('');
    setVerifyMessage('');
    tabAnim.value = withTiming(tab === 'signin' ? 0 : 1, { duration: 250 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [tabAnim]);

  const signinTabStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tabAnim.value, [0, 1], [1, 0.4]),
  }));
  const signupTabStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tabAnim.value, [0, 1], [0.4, 1]),
  }));
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: withTiming(tabAnim.value === 0 ? 0 : 0, { duration: 0 }) }],
    left: `${tabAnim.value * 50}%` as unknown as number,
  }));

  const handleSubmit = useCallback(async () => {
    setError('');
    setVerifyMessage('');

    if (!email.trim() || !password.trim()) {
      setError('Please enter email and password.');
      return;
    }

    if (activeTab === 'signup') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const { error: signUpError } = await signUp(email.trim(), password);
      if (signUpError) {
        setError(signUpError);
      }
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const { error: signInError } = await signIn(email.trim(), password);
      if (signInError) {
        setError(signInError);
      }
    }
  }, [activeTab, email, password, confirmPassword, signIn, signUp]);

  const handleForgotPassword = () => {
    Alert.alert('Reset Password', 'Email password@email.com for support');
  };

  return (
    <View style={styles.container}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <SafeAreaView edges={['top']}>
            <Animated.View entering={FadeIn.delay(100)} style={styles.heroSection}>
              <Image
                source={require('../../assets/logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
              <Text style={styles.appSubtitle}>AI Interior Design</Text>
            </Animated.View>
          </SafeAreaView>

          <Animated.View entering={FadeInDown.delay(200)} style={styles.card}>
            <View style={styles.tabRow}>
              <Animated.View style={[styles.tabIndicator, indicatorStyle]} />
              <Pressable style={styles.tab} onPress={() => switchToTab('signin')}>
                <Animated.Text style={[styles.tabText, signinTabStyle]}>Sign In</Animated.Text>
              </Pressable>
              <Pressable style={styles.tab} onPress={() => switchToTab('signup')}>
                <Animated.Text style={[styles.tabText, signupTabStyle]}>Sign Up</Animated.Text>
              </Pressable>
            </View>

            <View style={styles.formBody}>
              {verifyMessage ? (
                <Animated.View entering={FadeInDown} style={styles.verifyBox}>
                  <Text style={styles.verifyText}>{verifyMessage}</Text>
                </Animated.View>
              ) : null}

              {error ? (
                <Animated.View entering={FadeInDown} style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </Animated.View>
              ) : null}

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Email</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Password</Text>
                <TextInput
                  ref={passwordRef}
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  returnKeyType={activeTab === 'signup' ? 'next' : 'done'}
                  onSubmitEditing={() => {
                    if (activeTab === 'signup') confirmRef.current?.focus();
                    else handleSubmit();
                  }}
                />
              </View>

              {activeTab === 'signup' && (
                <Animated.View entering={FadeInDown.duration(200)} style={styles.field}>
                  <Text style={styles.fieldLabel}>Confirm Password</Text>
                  <TextInput
                    ref={confirmRef}
                    style={styles.input}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="••••••••"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit}
                  />
                </Animated.View>
              )}

              {activeTab === 'signin' && (
                <Pressable onPress={handleForgotPassword} style={styles.forgotRow}>
                  <Text style={styles.forgotText}>Forgot password?</Text>
                </Pressable>
              )}

              <Pressable
                onPress={handleSubmit}
                disabled={isLoading}
                style={styles.submitBtnWrapper}
              >
                <LinearGradient
                  colors={isLoading ? [colors.border, colors.border] : gradients.primary as any}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.submitBtn}
                >
                  {isLoading ? (
                    <ActivityIndicator color={colors.background} size="small" />
                  ) : (
                    <Text style={styles.submitBtnText}>
                      {activeTab === 'signin' ? 'Sign In' : 'Create Account'}
                    </Text>
                  )}
                </LinearGradient>
              </Pressable>
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(350)} style={styles.footer}>
            <Text style={styles.footerText}>Questions? Contact us at</Text>
            <Text style={styles.footerEmail}>contactsnl.ai@gmail.com</Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.background },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  heroSection: {
    alignItems: 'center',
    height: 220,
    justifyContent: 'flex-end',
    paddingBottom: spacing.sm,
    overflow: 'visible',
  },
  logoImage: {
    position: 'absolute',
    top: -40,
    width: 300,
    height: 300,
  },
  appSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  tabRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    position: 'relative',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    width: '50%',
    height: 2,
    backgroundColor: colors.primary,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  tabText: {
    ...typography.buttonSm,
    color: colors.text,
  },
  formBody: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  verifyBox: {
    backgroundColor: colors.success + '22',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.success + '55',
  },
  verifyText: {
    ...typography.bodySmall,
    color: colors.success,
  },
  errorBox: {
    backgroundColor: colors.error + '22',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.error + '55',
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.error,
  },
  field: { gap: spacing.xs },
  fieldLabel: {
    ...typography.label,
    color: colors.textSecondary,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    ...typography.body,
    color: colors.text,
  },
  forgotRow: {
    alignItems: 'flex-end',
    marginTop: -spacing.xs,
  },
  forgotText: {
    ...typography.bodySmall,
    color: colors.primary,
  },
  submitBtnWrapper: {
    marginTop: spacing.xs,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  submitBtn: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.lg,
    minHeight: 52,
  },
  submitBtnText: {
    ...typography.button,
    color: colors.background,
    fontWeight: '700',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.xs,
  },
  footerText: {
    ...typography.bodySmall,
    color: colors.textMuted,
  },
  footerEmail: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },
});
