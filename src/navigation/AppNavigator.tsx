import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useProjectStore } from '../store/projectStore';
import { hasOnboarded } from '../services/storage';
import { RootStackParamList } from '../types';
import { colors } from '../theme';

import OnboardingScreen from '../screens/OnboardingScreen';
import HomeScreen from '../screens/HomeScreen';
import NewProjectScreen from '../screens/NewProjectScreen';
import ChatbotScreen from '../screens/ChatbotScreen';
import DesignBriefScreen from '../screens/DesignBriefScreen';
import ProjectDetailScreen from '../screens/ProjectDetailScreen';
import SubscriptionScreen from '../screens/SubscriptionScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

const NAV_THEME = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    primary: colors.primary,
    notification: colors.primary,
  },
};

export default function AppNavigator() {
  const { init, isInitialized } = useProjectStore();
  const [showOnboarding, setShowOnboarding] = useState<boolean | null>(null);

  useEffect(() => {
    const setup = async () => {
      await init();
      const onboarded = await hasOnboarded();
      setShowOnboarding(!onboarded);
    };
    setup();
  }, []);

  if (showOnboarding === null || !isInitialized) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={NAV_THEME}>
      <Stack.Navigator
        screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
        initialRouteName={showOnboarding ? 'Onboarding' : 'Main'}
      >
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="Main" component={HomeScreen} options={{ animation: 'fade' }} />
        <Stack.Screen name="NewProject" component={NewProjectScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="Chatbot" component={ChatbotScreen} />
        <Stack.Screen name="DesignBrief" component={DesignBriefScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="ProjectDetail" component={ProjectDetailScreen} />
        <Stack.Screen name="Subscription" component={SubscriptionScreen} options={{ animation: 'slide_from_bottom' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
