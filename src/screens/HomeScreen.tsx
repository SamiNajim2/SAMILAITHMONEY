import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
} from 'react-native';
import Animated, { FadeInDown, FadeIn, useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useProjectStore } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';
import ProjectCard from '../components/ProjectCard';
import { colors, gradients, spacing, typography, borderRadius, shadows } from '../theme';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function HomeScreen({ navigation }: Props) {
  const { projects, deleteProject } = useProjectStore();
  const { profile, user } = useAuthStore();
  const fabScale = useSharedValue(1);

  const fabStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.value }],
  }));

  const handleNewProject = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    fabScale.value = withSpring(0.9, {}, () => {
      fabScale.value = withSpring(1);
    });
    navigation.navigate('NewProject');
  }, [navigation]);

  const handleProjectPress = useCallback(
    (projectId: string) => {
      const project = projects.find((p) => p.id === projectId);
      if (!project) return;

      if (project.status === 'setup' || project.status === 'chatting') {
        navigation.navigate('Chatbot', { projectId });
      } else if (project.status === 'briefing') {
        navigation.navigate('DesignBrief', { projectId });
      } else {
        navigation.navigate('ProjectDetail', { projectId });
      }
    },
    [projects, navigation],
  );

  const handleDeleteProject = useCallback(
    (projectId: string) => {
      Alert.alert('Delete Project', 'Are you sure you want to delete this project?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteProject(projectId),
        },
      ]);
    },
    [deleteProject],
  );

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeTop}>
        <Animated.View entering={FadeIn.delay(100)} style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good morning ✨</Text>
            <Text style={styles.headerTitle}>Your Designs</Text>
          </View>
          <Pressable onPress={() => navigation.navigate('Account')} style={styles.avatarBtn}>
            <LinearGradient colors={gradients.primary as any} style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(user?.email?.[0] ?? 'U').toUpperCase()}
              </Text>
            </LinearGradient>
          </Pressable>
        </Animated.View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(150)}>
          <Pressable onPress={() => navigation.navigate('Subscription')} style={styles.creditsBar}>
            <View style={styles.creditsInfo}>
              <Text style={styles.creditsCount}>{profile?.credits ?? 0}</Text>
              <Text style={styles.creditsLabel}> credits remaining</Text>
            </View>
            <View style={[styles.planChip, profile?.subscription_status === 'active' ? styles.planChipPro : styles.planChipFree]}>
              <Text style={[styles.planChipText, profile?.subscription_status === 'active' ? styles.planChipTextPro : styles.planChipTextFree]}>
                {profile?.subscription_status === 'active' ? 'Pro' : 'Free'}
              </Text>
            </View>
          </Pressable>
        </Animated.View>

        {projects.length === 0 ? (
          <Animated.View entering={FadeInDown.delay(250)} style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🏠</Text>
            <Text style={styles.emptyTitle}>No Projects Yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap the button below to start your first AI design consultation
            </Text>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInDown.delay(200)}>
            <Text style={styles.sectionTitle}>Recent Projects</Text>
            {projects.map((project, index) => (
              <Animated.View key={project.id} entering={FadeInDown.delay(250 + index * 60)}>
                <ProjectCard project={project} onPress={() => handleProjectPress(project.id)} />
              </Animated.View>
            ))}
          </Animated.View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      <Animated.View style={[styles.fab, fabStyle]}>
        <Pressable
          onPressIn={() => {
            fabScale.value = withSpring(0.93, { damping: 15 });
          }}
          onPressOut={() => {
            fabScale.value = withSpring(1, { damping: 15 });
          }}
          onPress={handleNewProject}
        >
          <LinearGradient
            colors={gradients.primary as any}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.fabGradient, shadows.primary]}
          >
            <Text style={styles.fabIcon}>+</Text>
            <Text style={styles.fabLabel}>New Design</Text>
          </LinearGradient>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  safeTop: {
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  greeting: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.text,
  },
  avatarBtn: {},
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.background,
    fontWeight: '700',
    fontSize: 16,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  creditsBar: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  creditsInfo: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  creditsCount: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.primary,
  },
  creditsLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  planChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  planChipFree: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  planChipPro: {
    backgroundColor: colors.primary + '22',
    borderColor: colors.primary + '66',
  },
  planChipText: {
    ...typography.label,
  },
  planChipTextFree: {
    color: colors.textSecondary,
  },
  planChipTextPro: {
    color: colors.primary,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    gap: spacing.md,
  },
  emptyEmoji: {
    fontSize: 64,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.text,
  },
  emptySubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
  },
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
    left: spacing.lg,
    right: spacing.lg,
  },
  fabGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.xxl,
    paddingVertical: 18,
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  fabIcon: {
    fontSize: 22,
    color: colors.background,
    fontWeight: '700',
    lineHeight: 26,
  },
  fabLabel: {
    ...typography.button,
    color: colors.background,
    fontWeight: '700',
  },
});
