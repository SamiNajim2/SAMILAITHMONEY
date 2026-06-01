import React from 'react';
import { View, Text, Image, StyleSheet, Pressable } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Project, ROOM_TYPE_LABELS, ROOM_TYPE_ICONS } from '../types';
import { colors, borderRadius, spacing, typography, shadows } from '../theme';

interface ProjectCardProps {
  project: Project;
  onPress: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function ProjectCard({ project, onPress }: ProjectCardProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const thumbnail =
    project.generatedImages.length > 0
      ? project.generatedImages[project.generatedImages.length - 1].url
      : project.originalImageUri;

  const statusColor = {
    setup: colors.textMuted,
    chatting: colors.accent,
    briefing: colors.warning,
    generating: colors.primary,
    complete: colors.success,
  }[project.status];

  const statusLabel = {
    setup: 'Setup',
    chatting: 'In Progress',
    briefing: 'Reviewing Brief',
    generating: 'Generating',
    complete: 'Complete',
  }[project.status];

  return (
    <AnimatedPressable
      style={[animatedStyle, styles.card, shadows.card]}
      onPressIn={() => {
        scale.value = withSpring(0.97, { damping: 15 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 15 });
      }}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      <View style={styles.imageContainer}>
        {thumbnail ? (
          <Image source={{ uri: thumbnail }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.placeholderIcon}>{ROOM_TYPE_ICONS[project.roomType]}</Text>
          </View>
        )}
        <View style={[styles.statusBadge, { backgroundColor: statusColor + '22', borderColor: statusColor }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{project.name}</Text>
        <Text style={styles.roomType}>
          {ROOM_TYPE_ICONS[project.roomType]} {ROOM_TYPE_LABELS[project.roomType]}
        </Text>
        <View style={styles.footer}>
          <Text style={styles.date}>
            {project.updatedAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </Text>
          {project.generatedImages.length > 0 && (
            <Text style={styles.imageCount}>{project.generatedImages.length} design{project.generatedImages.length > 1 ? 's' : ''}</Text>
          )}
        </View>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  imageContainer: {
    height: 180,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: {
    fontSize: 56,
  },
  statusBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    ...typography.caption,
    fontWeight: '600',
  },
  info: {
    padding: spacing.md,
    gap: 4,
  },
  name: {
    ...typography.h4,
    color: colors.text,
  },
  roomType: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  date: {
    ...typography.caption,
    color: colors.textMuted,
  },
  imageCount: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
});
