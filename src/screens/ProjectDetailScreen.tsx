import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  Dimensions,
  Share,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Animated, { FadeInDown, FadeIn, SlideInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList, ROOM_TYPE_LABELS, ROOM_TYPE_ICONS } from '../types';
import { useProjectStore } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';
import { generateDesignImage } from '../services/openai';
import AnimatedButton from '../components/AnimatedButton';
import { colors, gradients, spacing, typography, borderRadius, shadows } from '../theme';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'ProjectDetail'>;
  route: RouteProp<RootStackParamList, 'ProjectDetail'>;
};

const { width } = Dimensions.get('window');

export default function ProjectDetailScreen({ navigation, route }: Props) {
  const { projectId } = route.params;
  const { getProject, addGeneratedImage, updateProject } = useProjectStore();
  const { deductCredit } = useAuthStore();
  const project = getProject(projectId);

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);

  const handleShare = useCallback(async () => {
    const image = project?.generatedImages[selectedImageIndex];
    if (!image) return;
    try {
      await Share.share({ message: `Check out my AI-designed ${ROOM_TYPE_LABELS[project!.roomType]}!`, url: image.url });
    } catch {}
  }, [project, selectedImageIndex]);

  const handleRegenerate = useCallback(async () => {
    if (!project?.designBrief) return;

    const hasCredit = await deductCredit();
    if (!hasCredit) {
      Alert.alert('No credits remaining', 'Upgrade to Pro for 50 credits/month.', [
        { text: 'Upgrade', onPress: () => navigation.navigate('Subscription') },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }

    setIsRegenerating(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const result = await generateDesignImage(project.designBrief.generationPrompt);
      addGeneratedImage(projectId, { url: result.url, prompt: project.designBrief.generationPrompt, revisedPrompt: result.revisedPrompt });
      setSelectedImageIndex((project.generatedImages.length));
    } catch {
      Alert.alert('Error', 'Failed to regenerate. Please try again.');
    }

    setIsRegenerating(false);
  }, [project, projectId]);

  if (!project) return null;

  const latestImage = project.generatedImages[selectedImageIndex];
  const hasOriginal = !!project.originalImageUri;

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.navigate('Main')} style={styles.backBtn}>
            <Text style={styles.backIcon}>←</Text>
          </Pressable>
          <View style={styles.headerTitle}>
            <Text style={styles.headerTitleText} numberOfLines={1}>{project.name}</Text>
            <Text style={styles.headerSubtitle}>{ROOM_TYPE_ICONS[project.roomType]} {ROOM_TYPE_LABELS[project.roomType]}</Text>
          </View>
          <Pressable onPress={handleShare} style={styles.shareBtn}>
            <Text style={styles.shareBtnText}>Share</Text>
          </Pressable>
        </View>
      </SafeAreaView>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeIn} style={styles.imageContainer}>
          {latestImage ? (
            <Image
              source={{ uri: showOriginal ? project.originalImageUri : latestImage.url }}
              style={styles.mainImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <ActivityIndicator color={colors.primary} size="large" />
              <Text style={styles.generatingText}>Generating your design...</Text>
            </View>
          )}

          {latestImage && (
            <View style={styles.imageOverlayBar}>
              <Pressable
                style={[styles.viewToggleBtn, !showOriginal && styles.viewToggleBtnActive]}
                onPress={() => setShowOriginal(false)}
              >
                <Text style={[styles.viewToggleText, !showOriginal && styles.viewToggleTextActive]}>AI Design</Text>
              </Pressable>
              {hasOriginal && (
                <Pressable
                  style={[styles.viewToggleBtn, showOriginal && styles.viewToggleBtnActive]}
                  onPress={() => setShowOriginal(true)}
                >
                  <Text style={[styles.viewToggleText, showOriginal && styles.viewToggleTextActive]}>Original</Text>
                </Pressable>
              )}
            </View>
          )}
        </Animated.View>

        {project.generatedImages.length > 1 && (
          <Animated.View entering={FadeInDown.delay(100)} style={styles.thumbnailRow}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnailScroll}>
              {project.generatedImages.map((img, i) => (
                <Pressable
                  key={img.id}
                  onPress={() => { setSelectedImageIndex(i); setShowOriginal(false); }}
                  style={[styles.thumbnail, i === selectedImageIndex && styles.thumbnailSelected]}
                >
                  <Image source={{ uri: img.url }} style={styles.thumbnailImg} />
                  {i === selectedImageIndex && <View style={styles.thumbnailOverlay} />}
                </Pressable>
              ))}
            </ScrollView>
          </Animated.View>
        )}

        {project.designBrief && (
          <Animated.View entering={FadeInDown.delay(150)} style={styles.section}>
            <Text style={styles.sectionTitle}>Design Summary</Text>
            <View style={styles.briefCard}>
              <Text style={styles.briefStyle}>{project.designBrief.style}</Text>
              <Text style={styles.briefSummary}>{project.designBrief.summary}</Text>
              {project.designBrief.changes?.length > 0 && (
                <View style={styles.changesList}>
                  {project.designBrief.changes.slice(0, 4).map((change) => (
                    <View key={change.id} style={styles.changeRow}>
                      <Text style={styles.changeDot}>•</Text>
                      <Text style={styles.changeText}>{change.description}</Text>
                    </View>
                  ))}
                  {project.designBrief.changes.length > 4 && (
                    <Text style={styles.moreChanges}>+{project.designBrief.changes.length - 4} more changes</Text>
                  )}
                </View>
              )}
            </View>
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(200)} style={styles.section}>
          <Text style={styles.sectionTitle}>Continue Designing</Text>
          <Text style={styles.sectionSubtitle}>Not satisfied? Keep chatting with Decora to refine your design.</Text>

          <View style={styles.actionRow}>
            <AnimatedButton
              label="Continue Chat"
              onPress={() => navigation.navigate('Chatbot', { projectId })}
              variant="secondary"
              style={styles.actionBtn}
            />
            <AnimatedButton
              label={isRegenerating ? 'Generating...' : 'Regenerate'}
              onPress={handleRegenerate}
              variant="primary"
              loading={isRegenerating}
              style={styles.actionBtn}
            />
          </View>
        </Animated.View>

        <View style={{ height: 60 }} />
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
  headerTitle: { flex: 1, alignItems: 'center' },
  headerTitleText: { ...typography.h4, color: colors.text },
  headerSubtitle: { ...typography.caption, color: colors.textSecondary },
  shareBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shareBtnText: { ...typography.buttonSm, color: colors.text },
  scroll: { flex: 1 },
  imageContainer: {
    width: '100%',
    height: 320,
    position: 'relative',
    backgroundColor: colors.surface,
  },
  mainImage: { width: '100%', height: '100%' },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  generatingText: { ...typography.body, color: colors.textSecondary },
  imageOverlayBar: {
    position: 'absolute',
    bottom: spacing.md,
    left: '50%',
    transform: [{ translateX: -80 }],
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: borderRadius.full,
    padding: 4,
    gap: 4,
  },
  viewToggleBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  viewToggleBtnActive: { backgroundColor: colors.primary },
  viewToggleText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  viewToggleTextActive: { color: colors.background },
  thumbnailRow: { paddingVertical: spacing.md },
  thumbnailScroll: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
  },
  thumbnailSelected: { borderColor: colors.primary },
  thumbnailImg: { width: '100%', height: '100%' },
  thumbnailOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.primary + '22' },
  section: { paddingHorizontal: spacing.lg, marginTop: spacing.lg, gap: spacing.md },
  sectionTitle: { ...typography.h3, color: colors.text },
  sectionSubtitle: { ...typography.bodySmall, color: colors.textSecondary },
  briefCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  briefStyle: { ...typography.label, color: colors.primary },
  briefSummary: { ...typography.body, color: colors.textSecondary },
  changesList: { gap: spacing.xs, marginTop: spacing.sm },
  changeRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  changeDot: { color: colors.primary, fontWeight: '700' },
  changeText: { ...typography.bodySmall, color: colors.text, flex: 1 },
  moreChanges: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  actionRow: { flexDirection: 'row', gap: spacing.md },
  actionBtn: { flex: 1 },
});
