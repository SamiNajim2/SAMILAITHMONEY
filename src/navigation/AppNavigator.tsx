import React, { useEffect, useState } from 'react';
import { View, Image } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Linking from 'expo-linking';
import { useProjectStore } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import { hasOnboarded } from '../services/storage';
import { RootStackParamList } from '../types';
import { colors } from '../theme';

import AuthScreen from '../screens/AuthScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import HomeScreen from '../screens/HomeScreen';
import NewProjectScreen from '../screens/NewProjectScreen';
import ChatbotScreen from '../screens/ChatbotScreen';
import DesignBriefScreen from '../screens/DesignBriefScreen';
import ProjectDetailScreen from '../screens/ProjectDetailScreen';
import SubscriptionScreen from '../screens/SubscriptionScreen';
import AccountScreen from '../screens/AccountScreen';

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
  const { init } = useProjectStore();
  const { initialize, user } = useAuthStore();
  const [isReady, setIsReady] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  useEffect(() => {
    const setup = async () => {
      await Promise.all([init(), initialize()]);
      const done = await hasOnboarded();
      setNeedsOnboarding(!done);
      setIsReady(true);
    };
    setup();

    const handleUrl = async ({ url }: { url: string }) => {
      if (!url.includes('auth/callback')) return;
      const parsed = Linking.parse(url);
      const code = parsed.queryParams?.code as string | undefined;
      const accessToken = parsed.queryParams?.access_token as string | undefined;
      const refreshToken = parsed.queryParams?.refresh_token as string | undefined;
      if (code) {
        await supabase.auth.exchangeCodeForSession(code);
      } else if (accessToken && refreshToken) {
        await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
      }
    };

    Linking.getInitialURL().then(url => { if (url) handleUrl({ url }); });
    const sub = Linking.addEventListener('url', handleUrl);
    return () => sub.remove();
  }, []);

  if (!isReady) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <Image
          source={require('../../assets/icon.png')}
          style={{ width: 140, height: 140 }}
          resizeMode="contain"
        />
      </View>
    );
  }

  return (
    <NavigationContainer theme={NAV_THEME}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        {!user ? (
          // Not authenticated — only show auth screen
          <Stack.Screen
            name="Auth"
            component={AuthScreen}
            options={{ animation: 'fade', gestureEnabled: false }}
          />
        ) : (
          // Authenticated — show all app screens.
          // If needsOnboarding, Onboarding is first so it appears automatically.
          // OnboardingScreen navigates to 'Main' which exists in this stack.
          <>
            {needsOnboarding && (
              <Stack.Screen name="Onboarding" component={OnboardingScreen} />
            )}
            <Stack.Screen name="Main" component={HomeScreen} options={{ animation: 'fade' }} />
            <Stack.Screen name="NewProject" component={NewProjectScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="Chatbot" component={ChatbotScreen} />
            <Stack.Screen name="DesignBrief" component={DesignBriefScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="ProjectDetail" component={ProjectDetailScreen} />
            <Stack.Screen name="Subscription" component={SubscriptionScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="Account" component={AccountScreen} options={{ animation: 'slide_from_right' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
