import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  Image,
  ViewToken,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  FadeIn,
  FadeInDown,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { setOnboarded } from '../services/storage';
import AnimatedButton from '../components/AnimatedButton';
import { colors, gradients, spacing, typography, borderRadius } from '../theme';

const { width, height } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    emoji: '✨',
    title: 'Visualize Your\nDream Space',
    subtitle: 'Upload any room photo and watch AI transform it into your perfect living space.',
    gradient: ['#1a1428', '#0A0A0F'],
    accentColor: '#C9A84C',
  },
  {
    id: '2',
    emoji: '🤖',
    title: 'Chat With Your\nAI Designer',
    subtitle: 'Describe changes in plain language. ARIA asks the right questions to nail every detail.',
    gradient: ['#141428', '#0A0A0F'],
    accentColor: '#7C6FCD',
  },
  {
    id: '3',
    emoji: '🎨',
    title: 'Generate Studio\nQuality Designs',
    subtitle: 'Review your design brief, approve it, and get photorealistic renders in seconds.',
    gradient: ['#141E28', '#0A0A0F'],
    accentColor: '#4CAF8A',
  },
];

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Onboarding'>;
};

export default function OnboardingScreen({ navigation }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems[0]?.index !== null && viewableItems[0]?.index !== undefined) {
        setActiveIndex(viewableItems[0].index);
      }
    },
    [],
  );

  const handleGetStarted = async () => {
    await setOnboarded();
    navigation.replace('Main');
  };

  const handleNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
    } else {
      handleGetStarted();
    }
  };

  const isLast = activeIndex === SLIDES.length - 1;

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
        renderItem={({ item, index }) => (
          <View style={styles.slide}>
            <LinearGradient
              colors={item.gradient as any}
              style={StyleSheet.absoluteFill}
            />
            <Animated.View entering={FadeIn.delay(200)} style={styles.slideContent}>
              <View style={[styles.emojiContainer, { backgroundColor: item.accentColor + '22', borderColor: item.accentColor + '44' }]}>
                <Text style={styles.emoji}>{item.emoji}</Text>
              </View>
              <Text style={styles.slideTitle}>{item.title}</Text>
              <Text style={styles.slideSubtitle}>{item.subtitle}</Text>
            </Animated.View>
          </View>
        )}
      />

      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: i === activeIndex ? colors.primary : colors.border,
                  width: i === activeIndex ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>

        <Animated.View entering={FadeInDown.delay(400)} style={styles.buttonRow}>
          {!isLast && (
            <AnimatedButton
              label="Skip"
              onPress={handleGetStarted}
              variant="ghost"
              style={styles.skipBtn}
            />
          )}
          <AnimatedButton
            label={isLast ? 'Get Started' : 'Next'}
            onPress={handleNext}
            variant="primary"
            style={isLast ? [styles.nextBtn, { flex: 1 }] : styles.nextBtn}
          />
        </Animated.View>
      </SafeAreaView>

      <Animated.View entering={FadeIn} style={styles.logoRow}>
        <LinearGradient colors={gradients.primary as any} style={styles.logoGradient}>
          <Text style={styles.logoText}>A</Text>
        </LinearGradient>
        <Text style={styles.appName}>ARIA Design</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  slide: {
    width,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  slideContent: {
    alignItems: 'center',
    gap: spacing.lg,
    marginTop: -spacing.xxxl,
  },
  emojiContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  emoji: {
    fontSize: 56,
  },
  slideTitle: {
    ...typography.h1,
    color: colors.text,
    textAlign: 'center',
    lineHeight: 40,
  },
  slideSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 300,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  skipBtn: {
    paddingHorizontal: spacing.md,
  },
  nextBtn: {
    flex: 1,
  },
  logoRow: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  logoGradient: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: colors.background,
    fontWeight: '900',
    fontSize: 20,
  },
  appName: {
    ...typography.h3,
    color: colors.text,
    letterSpacing: 0.5,
  },
});
