import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import { colors, borderRadius, spacing } from '../theme';

export default function TypingIndicator() {
  const dot1 = useSharedValue(0);
  const dot2 = useSharedValue(0);
  const dot3 = useSharedValue(0);

  useEffect(() => {
    const config = { duration: 400 };
    dot1.value = withRepeat(
      withSequence(withTiming(1, config), withTiming(0, config)),
      -1,
    );
    dot2.value = withRepeat(
      withDelay(150, withSequence(withTiming(1, config), withTiming(0, config))),
      -1,
    );
    dot3.value = withRepeat(
      withDelay(300, withSequence(withTiming(1, config), withTiming(0, config))),
      -1,
    );
  }, []);

  const dot1Style = useAnimatedStyle(() => ({
    transform: [{ translateY: -dot1.value * 6 }],
    opacity: 0.4 + dot1.value * 0.6,
  }));
  const dot2Style = useAnimatedStyle(() => ({
    transform: [{ translateY: -dot2.value * 6 }],
    opacity: 0.4 + dot2.value * 0.6,
  }));
  const dot3Style = useAnimatedStyle(() => ({
    transform: [{ translateY: -dot3.value * 6 }],
    opacity: 0.4 + dot3.value * 0.6,
  }));

  return (
    <View style={styles.container}>
      <View style={styles.bubble}>
        <Animated.View style={[styles.dot, dot1Style]} />
        <Animated.View style={[styles.dot, dot2Style]} />
        <Animated.View style={[styles.dot, dot3Style]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  bubble: {
    backgroundColor: colors.aiBubble,
    borderRadius: borderRadius.lg,
    borderBottomLeftRadius: 4,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
});
