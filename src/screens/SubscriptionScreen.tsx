import React from 'react';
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
import { useProjectStore } from '../store/projectStore';
import AnimatedButton from '../components/AnimatedButton';
import { colors, gradients, spacing, typography, borderRadius, shadows } from '../theme';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

const FREE_FEATURES = [
  { label: 'Unlimited projects', included: true },
  { label: 'Unlimited chat history', included: true },
  { label: '25 image generations', included: true },
  { label: 'HD quality renders', included: false },
  { label: 'Priority generation', included: false },
  { label: 'Multiple style variations', included: false },
];

const PRO_FEATURES = [
  { label: 'Unlimited projects', included: true },
  { label: 'Unlimited chat history', included: true },
  { label: '250 image generations / month', included: true },
  { label: 'HD quality renders', included: true },
  { label: 'Priority generation', included: true },
  { label: 'Multiple style variations', included: true },
];

export default function SubscriptionScreen({ navigation }: Props) {
  const { user, upgradeUser } = useProjectStore();

  const handleUpgrade = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      'Stripe Integration',
      'Stripe payment will be integrated here. For now, upgrading for free!',
      [
        {
          text: 'Upgrade (Demo)',
          onPress: () => {
            upgradeUser();
            Alert.alert('You\'re Pro! 🎉', 'You now have 250 generations available.', [
              { text: 'Let\'s Design!', onPress: () => navigation.goBack() },
            ]);
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  const isPro = user.plan === 'pro';
  const remaining = user.generationsLimit - user.generationsUsed;

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backIcon}>←</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Plans</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeIn.delay(100)} style={styles.heroSection}>
          <LinearGradient colors={['#1A1428', '#0A0A0F']} style={styles.heroGrad}>
            <Text style={styles.heroEmoji}>🏠</Text>
            <Text style={styles.heroTitle}>Transform Any Space</Text>
            <Text style={styles.heroSubtitle}>
              Choose the plan that fits your design journey
            </Text>
            <View style={styles.usageRow}>
              <Text style={styles.usageText}>{remaining} generations remaining</Text>
            </View>
          </LinearGradient>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150)} style={styles.planCard}>
          <View style={styles.planHeader}>
            <Text style={styles.planName}>Free</Text>
            <View style={styles.priceRow}>
              <Text style={styles.price}>$0</Text>
              <Text style={styles.pricePeriod}>/month</Text>
            </View>
          </View>
          <View style={styles.featuresList}>
            {FREE_FEATURES.map((f) => (
              <View key={f.label} style={styles.featureRow}>
                <Text style={[styles.featureCheck, { color: f.included ? colors.success : colors.textMuted }]}>
                  {f.included ? '✓' : '✕'}
                </Text>
                <Text style={[styles.featureLabel, !f.included && styles.featureLabelDisabled]}>{f.label}</Text>
              </View>
            ))}
          </View>
          {!isPro && (
            <View style={styles.currentBadge}>
              <Text style={styles.currentBadgeText}>Current Plan</Text>
            </View>
          )}
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200)}>
          <LinearGradient colors={['#1E1428', '#1A1020']} style={[styles.planCard, styles.proPlanCard]}>
            <View style={styles.proTopBadge}>
              <LinearGradient colors={gradients.primary as any} style={styles.proBadge}>
                <Text style={styles.proBadgeText}>MOST POPULAR</Text>
              </LinearGradient>
            </View>

            <View style={styles.planHeader}>
              <Text style={[styles.planName, styles.proName]}>Pro</Text>
              <View style={styles.priceRow}>
                <Text style={[styles.price, styles.proPrice]}>$19</Text>
                <Text style={styles.pricePeriod}>/month</Text>
              </View>
            </View>

            <View style={styles.featuresList}>
              {PRO_FEATURES.map((f) => (
                <View key={f.label} style={styles.featureRow}>
                  <LinearGradient colors={gradients.primary as any} style={styles.checkGradient}>
                    <Text style={styles.proCheck}>✓</Text>
                  </LinearGradient>
                  <Text style={styles.featureLabel}>{f.label}</Text>
                </View>
              ))}
            </View>

            {isPro ? (
              <View style={[styles.currentBadge, styles.proCurrentBadge]}>
                <Text style={[styles.currentBadgeText, { color: colors.primary }]}>Current Plan ✨</Text>
              </View>
            ) : (
              <AnimatedButton
                label="Upgrade to Pro"
                onPress={handleUpgrade}
                variant="primary"
                style={styles.upgradeBtn}
              />
            )}
          </LinearGradient>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(250)} style={styles.faqSection}>
          <Text style={styles.faqTitle}>Frequently Asked</Text>
          {[
            {
              q: 'Do unused generations roll over?',
              a: 'Pro generations reset monthly. Free users keep their 25 lifetime.',
            },
            {
              q: 'Can I cancel anytime?',
              a: 'Yes, cancel anytime. You keep access until end of billing period.',
            },
            {
              q: 'What counts as a generation?',
              a: 'Each AI-generated design image uses one generation.',
            },
          ].map((item) => (
            <View key={item.q} style={styles.faqItem}>
              <Text style={styles.faqQ}>{item.q}</Text>
              <Text style={styles.faqA}>{item.a}</Text>
            </View>
          ))}
        </Animated.View>

        <View style={{ height: 40 }} />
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
  heroSection: { borderRadius: borderRadius.xl, overflow: 'hidden' },
  heroGrad: {
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  heroEmoji: { fontSize: 48 },
  heroTitle: { ...typography.h2, color: colors.text, textAlign: 'center' },
  heroSubtitle: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  usageRow: {
    backgroundColor: colors.primary + '22',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.primary + '44',
  },
  usageText: { ...typography.bodySmall, color: colors.primary, fontWeight: '600' },
  planCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.lg,
    ...shadows.card,
  },
  proPlanCard: {
    borderColor: colors.primary + '44',
    position: 'relative',
    overflow: 'hidden',
  },
  proTopBadge: { alignItems: 'flex-end', marginTop: -spacing.sm },
  proBadge: {
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  proBadgeText: { ...typography.label, color: colors.background, fontWeight: '800' },
  planHeader: { gap: spacing.xs },
  planName: { ...typography.h3, color: colors.textSecondary },
  proName: { color: colors.primary },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  price: { ...typography.h1, color: colors.text, fontSize: 40 },
  proPrice: { color: colors.primary },
  pricePeriod: { ...typography.body, color: colors.textSecondary },
  featuresList: { gap: spacing.md },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  featureCheck: { width: 20, fontWeight: '700', fontSize: 16 },
  checkGradient: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proCheck: { color: colors.background, fontWeight: '700', fontSize: 12 },
  featureLabel: { ...typography.body, color: colors.text, flex: 1 },
  featureLabelDisabled: { color: colors.textMuted },
  currentBadge: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  proCurrentBadge: { borderColor: colors.primary + '44', backgroundColor: colors.primary + '11' },
  currentBadgeText: { ...typography.buttonSm, color: colors.textSecondary },
  upgradeBtn: { width: '100%' },
  faqSection: { gap: spacing.md },
  faqTitle: { ...typography.h3, color: colors.text },
  faqItem: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
  faqQ: { ...typography.body, color: colors.text, fontWeight: '600' },
  faqA: { ...typography.bodySmall, color: colors.textSecondary },
});
