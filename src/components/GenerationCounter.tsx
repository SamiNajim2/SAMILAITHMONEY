import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, borderRadius, spacing, typography, gradients } from '../theme';
import { UserProfile } from '../types';

interface GenerationCounterProps {
  user: UserProfile;
  onUpgrade?: () => void;
}

export default function GenerationCounter({ user, onUpgrade }: GenerationCounterProps) {
  const remaining = user.generationsLimit - user.generationsUsed;
  const pct = Math.max(0, remaining / user.generationsLimit);
  const isLow = pct < 0.25;
  const isEmpty = remaining <= 0;

  const barColor = isEmpty ? colors.error : isLow ? colors.warning : colors.primary;

  return (
    <Pressable onPress={onUpgrade} style={styles.container}>
      <View style={styles.header}>
        <View style={styles.planBadge}>
          {user.plan === 'pro' ? (
            <LinearGradient colors={gradients.primary as any} style={styles.proBadge}>
              <Text style={styles.proBadgeText}>PRO</Text>
            </LinearGradient>
          ) : (
            <View style={styles.freeBadge}>
              <Text style={styles.freeBadgeText}>FREE</Text>
            </View>
          )}
        </View>
        <Text style={styles.countText}>
          <Text style={{ color: isEmpty ? colors.error : colors.text, fontWeight: '700' }}>{remaining}</Text>
          <Text style={styles.limitText}> / {user.generationsLimit}</Text>
        </Text>
      </View>

      <View style={styles.barBg}>
        <View style={[styles.barFill, { width: `${pct * 100}%` as any, backgroundColor: barColor }]} />
      </View>

      <View style={styles.footer}>
        <Text style={styles.label}>{isEmpty ? 'Out of generations' : `${remaining} generations left`}</Text>
        {user.plan === 'free' && (
          <Text style={styles.upgradeText}>Upgrade →</Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planBadge: {},
  proBadge: {
    borderRadius: borderRadius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  proBadgeText: {
    ...typography.label,
    color: colors.background,
    fontWeight: '800',
  },
  freeBadge: {
    borderRadius: borderRadius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  freeBadgeText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  countText: {
    ...typography.body,
    color: colors.text,
  },
  limitText: {
    color: colors.textMuted,
  },
  barBg: {
    height: 6,
    backgroundColor: colors.surface,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  upgradeText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
});
