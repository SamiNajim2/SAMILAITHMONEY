import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Animated, { FadeInDown, FadeIn, SlideInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList, DesignChange } from '../types';
import { useProjectStore } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';
import { generateDesignImage } from '../services/openai';
import AnimatedButton from '../components/AnimatedButton';
import { colors, gradients, spacing, typography, borderRadius, shadows } from '../theme';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'DesignBrief'>;
  route: RouteProp<RootStackParamList, 'DesignBrief'>;
};

const CATEGORY_CONFIG: Record<DesignChange['category'], { label: string; color: string; icon: string }> = {
  add: { label: 'Add', color: colors.success, icon: '➕' },
  remove: { label: 'Remove', color: colors.error, icon: '🗑️' },
  change: { label: 'Change', color: colors.warning, icon: '🔄' },
  keep: { label: 'Keep', color: colors.accent, icon: '✓' },
};

export default function DesignBriefScreen({ navigation, route }: Props) {
  const { projectId } = route.params;
  const { getProject, addGeneratedImage, updateProject } = useProjectStore();
  const { deductCredit } = useAuthStore();
  const project = getProject(projectId);
  const brief = project?.designBrief;

  const [isGenerating, setIsGenerating] = useState(false);

  const handleApproveAndGenerate = useCallback(async () => {
    if (!brief || !project) return;

    const hasCredit = await deductCredit();
    if (!hasCredit) {
      Alert.alert(
        'No credits remaining',
        'Upgrade to Pro for 50 credits/month.',
        [
          { text: 'Upgrade', onPress: () => navigation.navigate('Subscription') },
          { text: 'Cancel', style: 'cancel' },
        ],
      );
      return;
    }

    setIsGenerating(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateProject(projectId, { status: 'generating' });

    try {
      const referenceImageUris = project.chatHistory
        .filter(m => m.role === 'user')
        .flatMap(m => m.imageUris ?? (m.imageUri ? [m.imageUri] : []));

      const result = await generateDesignImage(
        brief.generationPrompt,
        project.originalImageUri,
        referenceImageUris.length > 0 ? referenceImageUris : undefined,
      );
      addGeneratedImage(projectId, {
        url: result.url,
        prompt: brief.generationPrompt,
        revisedPrompt: result.revisedPrompt,
      });
      navigation.replace('ProjectDetail', { projectId });
    } catch (e: any) {
      updateProject(projectId, { status: 'briefing' });
      console.error('Image generation error:', e);
      Alert.alert('Generation Failed', e?.message ?? 'Unable to generate image. Please try again.');
    }

    setIsGenerating(false);
  }, [brief, project, projectId]);

  const handleEditBrief = useCallback(() => {
    navigation.navigate('Chatbot', { projectId });
  }, [projectId, navigation]);

  if (!project || !brief) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backIcon}>←</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Design Brief</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeIn.delay(100)} style={styles.heroCard}>
          <LinearGradient colors={['#1E1E35', '#2A1E35']} style={styles.heroGradient}>
            <Text style={styles.heroEmoji}>✨</Text>
            <Text style={styles.heroLabel}>AI DESIGN BRIEF</Text>
            <Text style={styles.heroTitle}>{brief.style}</Text>
            <Text style={styles.heroSummary}>{brief.summary}</Text>
          </LinearGradient>
        </Animated.View>

        {brief.colorPalette?.length > 0 && (
          <Animated.View entering={FadeInDown.delay(150)} style={styles.section}>
            <Text style={styles.sectionTitle}>Color Palette</Text>
            <View style={styles.colorRow}>
              {brief.colorPalette.map((color, i) => (
                <View key={i} style={styles.colorSwatch}>
                  <View style={[styles.swatchCircle, { backgroundColor: color.startsWith('#') ? color : '#C9A84C' }]} />
                  <Text style={styles.colorLabel}>{color}</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(200)} style={styles.section}>
          <Text style={styles.sectionTitle}>Design Changes</Text>
          <Text style={styles.sectionSubtitle}>Review everything Decora will do to your space</Text>

          <View style={styles.changesList}>
            {brief.changes?.map((change, i) => {
              const config = CATEGORY_CONFIG[change.category] ?? CATEGORY_CONFIG.change;
              return (
                <Animated.View key={change.id} entering={FadeInDown.delay(250 + i * 50)} style={styles.changeCard}>
                  <View style={[styles.changeIcon, { backgroundColor: config.color + '22' }]}>
                    <Text style={styles.changeIconText}>{config.icon}</Text>
                  </View>
                  <View style={styles.changeContent}>
                    <View style={styles.changeHeader}>
                      <Text style={styles.changeTitle}>{change.description}</Text>
                      <View style={[styles.categoryBadge, { backgroundColor: config.color + '22', borderColor: config.color + '55' }]}>
                        <Text style={[styles.categoryBadgeText, { color: config.color }]}>{config.label}</Text>
                      </View>
                    </View>
                    {change.details && (
                      <Text style={styles.changeDetails}>{change.details}</Text>
                    )}
                  </View>
                </Animated.View>
              );
            })}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(350)} style={styles.approvalSection}>
          <LinearGradient colors={['#1E2A1E', '#1A2A1A']} style={styles.approvalCard}>
            <Text style={styles.approvalIcon}>🎨</Text>
            <Text style={styles.approvalTitle}>Ready to Generate?</Text>
            <Text style={styles.approvalSubtitle}>
              Decora will create a photorealistic render of your redesigned{' '}
              {project.roomType.replace('_', ' ')} based on this brief.
            </Text>
            <View style={styles.approvalStats}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{brief.changes?.length ?? 0}</Text>
                <Text style={styles.statLabel}>Changes</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.stat}>
                <Text style={styles.statValue}>HD</Text>
                <Text style={styles.statLabel}>Quality</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.stat}>
                <Text style={styles.statValue}>~30s</Text>
                <Text style={styles.statLabel}>Time</Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        <View style={{ height: 140 }} />
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.bottomBar}>
        <AnimatedButton
          label="Edit Brief"
          onPress={handleEditBrief}
          variant="ghost"
          style={styles.editBtn}
        />
        <AnimatedButton
          label={isGenerating ? 'Generating...' : 'Approve & Generate'}
          onPress={handleApproveAndGenerate}
          variant="primary"
          loading={isGenerating}
          style={styles.generateBtn}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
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
  heroCard: { borderRadius: borderRadius.xl, overflow: 'hidden', ...shadows.card },
  heroGradient: {
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.accent + '33',
  },
  heroEmoji: { fontSize: 40 },
  heroLabel: { ...typography.label, color: colors.accent },
  heroTitle: { ...typography.h2, color: colors.text, textAlign: 'center' },
  heroSummary: { ...typography.body, color: colors.textSecondary, textAlign: 'center', lineHeight: 24 },
  section: { gap: spacing.md },
  sectionTitle: { ...typography.h3, color: colors.text },
  sectionSubtitle: { ...typography.bodySmall, color: colors.textSecondary, marginTop: -spacing.sm },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  colorSwatch: { alignItems: 'center', gap: 6 },
  swatchCircle: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: colors.border },
  colorLabel: { ...typography.caption, color: colors.textSecondary, maxWidth: 64, textAlign: 'center' },
  changesList: { gap: spacing.sm },
  changeCard: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  changeIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  changeIconText: { fontSize: 18 },
  changeContent: { flex: 1, gap: 4 },
  changeHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  changeTitle: { ...typography.body, color: colors.text, fontWeight: '600', flex: 1 },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  categoryBadgeText: { ...typography.caption, fontWeight: '700' },
  changeDetails: { ...typography.bodySmall, color: colors.textSecondary },
  approvalSection: {},
  approvalCard: {
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.success + '33',
  },
  approvalIcon: { fontSize: 40 },
  approvalTitle: { ...typography.h3, color: colors.text },
  approvalSubtitle: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  approvalStats: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl, marginTop: spacing.sm },
  stat: { alignItems: 'center', gap: 4 },
  statValue: { ...typography.h3, color: colors.primary },
  statLabel: { ...typography.caption, color: colors.textMuted },
  statDivider: { width: 1, height: 32, backgroundColor: colors.border },
  bottomBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    paddingTop: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.md,
  },
  editBtn: { flex: 1 },
  generateBtn: { flex: 2 },
});
