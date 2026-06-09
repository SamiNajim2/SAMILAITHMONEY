import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
} from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useAuthStore } from '../store/authStore';
import { colors, gradients, spacing, typography, borderRadius, shadows } from '../theme';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

export default function AccountScreen({ navigation }: Props) {
  const { user, profile, signOut } = useAuthStore();

  const isPro = profile?.subscription_status === 'active';

  const handleSignOut = useCallback(() => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          await signOut();
        },
      },
    ]);
  }, [signOut]);

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backIcon}>←</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Account</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeIn.delay(100)} style={styles.profileCard}>
          <LinearGradient colors={['#1E1E35', '#141428']} style={styles.profileGradient}>
            <LinearGradient colors={gradients.primary as any} style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(user?.email?.[0] ?? 'U').toUpperCase()}
              </Text>
            </LinearGradient>
            <Text style={styles.emailText}>{user?.email ?? ''}</Text>
            <View style={[styles.planBadge, isPro ? styles.planBadgePro : styles.planBadgeFree]}>
              <Text style={[styles.planBadgeText, isPro ? styles.planBadgeTextPro : styles.planBadgeTextFree]}>
                {isPro ? 'Pro' : 'Free'}
              </Text>
            </View>
          </LinearGradient>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150)} style={styles.creditsCard}>
          <Text style={styles.creditsLabel}>Credits Remaining</Text>
          <Text style={styles.creditsValue}>{profile?.credits ?? 0}</Text>
          <Text style={styles.creditsSubtext}>image generations available</Text>
        </Animated.View>

        {isPro && profile?.subscription_end_date ? (
          <Animated.View entering={FadeInDown.delay(200)} style={styles.infoCard}>
            <Text style={styles.infoLabel}>Pro Plan Active Until</Text>
            <Text style={styles.infoValue}>{formatDate(profile.subscription_end_date)}</Text>
          </Animated.View>
        ) : null}

        {!isPro && (
          <Animated.View entering={FadeInDown.delay(200)}>
            <Pressable onPress={() => navigation.navigate('Subscription')} style={styles.upgradeBtnWrapper}>
              <LinearGradient colors={gradients.primary as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.upgradeBtn}>
                <Text style={styles.upgradeBtnText}>Upgrade to Pro</Text>
                <Text style={styles.upgradeBtnArrow}>→</Text>
              </LinearGradient>
            </Pressable>
          </Animated.View>
        )}

        <View style={{ height: 40 }} />

        <Animated.View entering={FadeInDown.delay(250)}>
          <Pressable onPress={handleSignOut} style={styles.signOutBtn}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { padding: spacing.sm },
  backIcon: { fontSize: 22, color: colors.text },
  headerTitle: { ...typography.h4, color: colors.text },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, gap: spacing.lg },
  profileCard: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    ...shadows.card,
  },
  profileGradient: {
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.background,
    fontWeight: '800',
    fontSize: 30,
  },
  emailText: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
  planBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  planBadgeFree: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  planBadgePro: {
    backgroundColor: colors.primary + '22',
    borderColor: colors.primary + '66',
  },
  planBadgeText: {
    ...typography.label,
  },
  planBadgeTextFree: {
    color: colors.textSecondary,
  },
  planBadgeTextPro: {
    color: colors.primary,
  },
  creditsCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.xs,
    ...shadows.card,
  },
  creditsLabel: { ...typography.label, color: colors.textSecondary },
  creditsValue: {
    fontSize: 64,
    fontWeight: '800',
    color: colors.primary,
    lineHeight: 72,
  },
  creditsSubtext: { ...typography.bodySmall, color: colors.textMuted },
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  infoLabel: { ...typography.label, color: colors.textSecondary },
  infoValue: { ...typography.body, color: colors.text, fontWeight: '600' },
  upgradeBtnWrapper: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  upgradeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: spacing.sm,
    borderRadius: borderRadius.lg,
  },
  upgradeBtnText: {
    ...typography.button,
    color: colors.background,
    fontWeight: '700',
  },
  upgradeBtnArrow: {
    color: colors.background,
    fontSize: 18,
    fontWeight: '700',
  },
  signOutBtn: {
    backgroundColor: colors.error + '22',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.error + '55',
    padding: spacing.lg,
    alignItems: 'center',
  },
  signOutText: {
    ...typography.button,
    color: colors.error,
  },
});
