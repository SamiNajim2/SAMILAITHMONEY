import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
  ActivityIndicator,
  Modal,
} from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList, ROOM_TYPE_LABELS } from '../types';
import { useProjectStore } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';
import { sendChatMessage, generateDesignBrief, getInitialGreeting, generateDesignImage } from '../services/openai';
import ChatMessageComponent from '../components/ChatMessage';
import TypingIndicator from '../components/TypingIndicator';
import { colors, gradients, spacing, typography, borderRadius } from '../theme';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Chatbot'>;
  route: RouteProp<RootStackParamList, 'Chatbot'>;
};

const QUICK_PROMPTS = [
  'Change the flooring',
  'Add a couch',
  'Repaint the walls',
  'Add better lighting',
  'Remove furniture',
  'Change window treatment',
];

export default function ChatbotScreen({ navigation, route }: Props) {
  const { projectId } = route.params;
  const { getProject, addChatMessage, setDesignBrief } = useProjectStore();
  const { deductCredit } = useAuthStore();

  const project = getProject(projectId);
  const [inputText, setInputText] = useState('');
  const [pendingImageUris, setPendingImageUris] = useState<string[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isGeneratingBrief, setIsGeneratingBrief] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [hasGreeted, setHasGreeted] = useState(false);
  const [expandedImageUri, setExpandedImageUri] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!project || hasGreeted || project.chatHistory.length > 0) return;
    setHasGreeted(true);
    sendInitialGreeting();
  }, [project?.id]);

  const sendInitialGreeting = async () => {
    if (!project) return;
    setIsTyping(true);
    try {
      const greeting = await getInitialGreeting(project.roomType, project.roomAnalysis ?? '');
      addChatMessage(projectId, { role: 'assistant', content: greeting });
    } catch {
      addChatMessage(projectId, {
        role: 'assistant',
        content: `Welcome! I'm Decora, your AI design consultant. I've reviewed your ${ROOM_TYPE_LABELS[project.roomType]} and I'm excited to help you transform it. What would you like to change or improve? ✨`,
      });
    }
    setIsTyping(false);
  };

  const handleSend = useCallback(async (overrideText?: string) => {
    const text = overrideText ?? inputText.trim();
    if (!text && pendingImageUris.length === 0) return;
    if (!project) return;

    const imageUris = [...pendingImageUris];
    setInputText('');
    setPendingImageUris([]);
    setIsTyping(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    addChatMessage(projectId, {
      role: 'user',
      content: text,
      imageUri: imageUris[0],
      imageUris: imageUris.length > 0 ? imageUris : undefined,
    });

    const existingChanges = project.chatHistory
      .filter((m) => m.role === 'user')
      .map((m) => `- ${m.content}`)
      .join('\n');

    try {
      const { text: replyText, imagePrompt } = await sendChatMessage(
        project.chatHistory,
        text,
        imageUris.length > 0 ? imageUris : undefined,
        project.roomAnalysis ?? '',
        project.roomType,
        existingChanges,
        project.originalImageUri,
      );
      addChatMessage(projectId, { role: 'assistant', content: replyText });
      setIsTyping(false);

      if (imagePrompt) {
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
          setIsTyping(false);
          return;
        }
        setIsGeneratingImage(true);
        try {
          // Collect all previously applied instructions to regenerate from the original photo
          const previousInstructions = project.chatHistory
            .filter(m => m.appliedEditInstruction)
            .map(m => m.appliedEditInstruction!);
          // Collect ALL reference images from entire chat history (user uploads only)
          const historyRefs = project.chatHistory
            .filter(m => m.role === 'user')
            .flatMap(m => m.imageUris ?? (m.imageUri ? [m.imageUri] : []))
            .filter(uri => !uri.startsWith('data:'));
          const currentRefs = imageUris.filter(uri => !uri.startsWith('data:'));
          const allRefs = [...new Set([...historyRefs, ...currentRefs])];
          // Always use original photo as base — apply all changes at once for consistent quality
          const result = await generateDesignImage(
            imagePrompt,
            project.originalImageUri,
            allRefs.length > 0 ? allRefs : undefined,
            previousInstructions.length > 0 ? previousInstructions : undefined,
          );
          addChatMessage(projectId, {
            role: 'assistant',
            content: "Here's your updated design! ✨",
            generatedImageUrl: result.url,
            appliedEditInstruction: imagePrompt,
          });
        } catch {
          addChatMessage(projectId, {
            role: 'assistant',
            content: "I couldn't generate the image right now. You can try again or use the Brief flow.",
          });
        }
        setIsGeneratingImage(false);
      }
    } catch (e: any) {
      addChatMessage(projectId, {
        role: 'assistant',
        content: "I'm sorry, I had trouble processing that. Could you try again?",
      });
      setIsTyping(false);
    }
  }, [inputText, pendingImageUris, project, projectId]);

  const handlePickImage = useCallback(() => {
    Alert.alert('Add Image Reference', undefined, [
      {
        text: 'Camera',
        onPress: async () => {
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status !== 'granted') {
            Alert.alert('Permission Required', 'Camera access is needed to take a photo.');
            return;
          }
          const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
          if (!r.canceled) setPendingImageUris(prev => [...prev, r.assets[0].uri]);
        },
      },
      {
        text: 'Photo Library',
        onPress: async () => {
          const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (status !== 'granted') {
            Alert.alert('Permission Required', 'Photo library access is needed to select a photo.');
            return;
          }
          const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
          if (!r.canceled) setPendingImageUris(prev => [...prev, r.assets[0].uri]);
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }, []);

  const handleGenerateBrief = useCallback(async () => {
    if (!project || project.chatHistory.length < 2) {
      Alert.alert('Keep Chatting', 'Tell Decora what you want to change first!');
      return;
    }
    setIsGeneratingBrief(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      const brief = await generateDesignBrief(project.chatHistory, project.roomAnalysis ?? '', project.roomType);
      setDesignBrief(projectId, brief);
      navigation.navigate('DesignBrief', { projectId });
    } catch {
      Alert.alert('Error', 'Failed to generate design brief. Please try again.');
    }
    setIsGeneratingBrief(false);
  }, [project, projectId]);

  const messages = project?.chatHistory ?? [];

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages.length, isTyping]);

  if (!project) return null;

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backIcon}>←</Text>
          </Pressable>
          <View style={styles.headerCenter}>
            <Image source={require('../../assets/icon.png')} style={styles.ariaAvatar} resizeMode="contain" />
            <View>
              <Text style={styles.headerTitle}>Decora</Text>
              <Text style={styles.headerSubtitle}>{ROOM_TYPE_LABELS[project.roomType]} Designer</Text>
            </View>
          </View>
          <Pressable
            onPress={handleGenerateBrief}
            disabled={isGeneratingBrief || messages.length < 2}
            style={[styles.briefBtn, (messages.length < 2) && styles.briefBtnDisabled]}
          >
            {isGeneratingBrief ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : (
              <Text style={styles.briefBtnText}>Brief →</Text>
            )}
          </Pressable>
        </View>
      </SafeAreaView>

      {project.originalImageUri && (
        <Animated.View entering={FadeIn} style={styles.roomPreviewBar}>
          <Image source={{ uri: project.originalImageUri }} style={styles.roomThumb} />
          <View style={styles.roomPreviewInfo}>
            <Text style={styles.roomPreviewLabel}>Your {ROOM_TYPE_LABELS[project.roomType]}</Text>
            {project.dimensions?.width && (
              <Text style={styles.roomDimText}>
                {project.dimensions.width} × {project.dimensions.length} {project.dimensions.unit}
              </Text>
            )}
          </View>
          <Text style={styles.editCount}>{project.chatHistory.filter((m) => m.role === 'user').length} requests</Text>
        </Animated.View>
      )}

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ChatMessageComponent
            message={item}
            onImagePress={(uri) => setExpandedImageUri(uri)}
          />
        )}
        ListHeaderComponent={
          messages.length === 0 ? (
            <Animated.View entering={FadeInDown.delay(200)} style={styles.quickPromptsContainer}>
              <Text style={styles.quickPromptsLabel}>Suggested requests</Text>
              <View style={styles.quickPrompts}>
                {QUICK_PROMPTS.map((p) => (
                  <Pressable
                    key={p}
                    style={styles.quickPromptChip}
                    onPress={() => handleSend(p)}
                  >
                    <Text style={styles.quickPromptText}>{p}</Text>
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          ) : null
        }
        ListFooterComponent={isTyping || isGeneratingImage ? <TypingIndicator /> : null}
        contentContainerStyle={styles.messageList}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
      />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SafeAreaView edges={['bottom']} style={styles.inputArea}>
          {pendingImageUris.length > 0 && (
            <View style={styles.pendingImageRow}>
              {pendingImageUris.map((uri, index) => (
                <View key={uri} style={styles.pendingThumbWrapper}>
                  <Image source={{ uri }} style={styles.pendingThumb} />
                  <Pressable
                    onPress={() => setPendingImageUris(prev => prev.filter((_, i) => i !== index))}
                    style={styles.removePendingBtn}
                  >
                    <Text style={styles.removePendingText}>✕</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          <View style={styles.inputRow}>
            <Pressable onPress={handlePickImage} style={styles.attachBtn}>
              <Text style={styles.attachIcon}>📎</Text>
            </Pressable>

            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Describe what you want to change..."
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={500}
              returnKeyType="send"
              submitBehavior="newline"
            />

            <Pressable
              onPress={() => handleSend()}
              disabled={(!inputText.trim() && pendingImageUris.length === 0) || isTyping}
              style={[styles.sendBtn, (!inputText.trim() && pendingImageUris.length === 0) && styles.sendBtnDisabled]}
            >
              <LinearGradient
                colors={(!inputText.trim() && pendingImageUris.length === 0) ? [colors.border, colors.border] : gradients.primary as any}
                style={styles.sendBtnGradient}
              >
                <Text style={styles.sendIcon}>↑</Text>
              </LinearGradient>
            </Pressable>
          </View>

          {messages.length >= 3 && (
            <Pressable onPress={handleGenerateBrief} disabled={isGeneratingBrief} style={styles.generateBriefBanner}>
              <LinearGradient colors={['#1E1E35', '#2A2A45']} style={styles.bannerGradient}>
                <Text style={styles.bannerEmoji}>✨</Text>
                <Text style={styles.bannerText}>
                  {isGeneratingBrief ? 'Creating design brief...' : 'Ready to generate your design brief?'}
                </Text>
                {!isGeneratingBrief && <Text style={styles.bannerArrow}>→</Text>}
                {isGeneratingBrief && <ActivityIndicator color={colors.primary} size="small" />}
              </LinearGradient>
            </Pressable>
          )}
        </SafeAreaView>
      </KeyboardAvoidingView>

      <Modal
        visible={!!expandedImageUri}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setExpandedImageUri(null)}
      >
        <Pressable
          style={styles.imageModalBackdrop}
          onPress={() => setExpandedImageUri(null)}
        >
          <Image
            source={{ uri: expandedImageUri ?? '' }}
            style={styles.imageModalFull}
            resizeMode="contain"
          />
          <Pressable
            style={styles.imageModalClose}
            onPress={() => setExpandedImageUri(null)}
          >
            <Text style={styles.imageModalCloseText}>✕</Text>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { padding: spacing.sm },
  backIcon: { fontSize: 22, color: colors.text },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  ariaAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  ariaAvatarText: { color: colors.background, fontWeight: '800', fontSize: 16 },
  headerTitle: { ...typography.h4, color: colors.text },
  headerSubtitle: { ...typography.caption, color: colors.textSecondary },
  briefBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  briefBtnDisabled: { borderColor: colors.border },
  briefBtnText: { ...typography.buttonSm, color: colors.primary },
  roomPreviewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  roomThumb: { width: 44, height: 44, borderRadius: borderRadius.sm },
  roomPreviewInfo: { flex: 1 },
  roomPreviewLabel: { ...typography.bodySmall, color: colors.text, fontWeight: '600' },
  roomDimText: { ...typography.caption, color: colors.textSecondary },
  editCount: { ...typography.caption, color: colors.textMuted },
  messageList: { paddingVertical: spacing.md },
  quickPromptsContainer: { padding: spacing.md, gap: spacing.sm },
  quickPromptsLabel: { ...typography.caption, color: colors.textSecondary },
  quickPrompts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  quickPromptChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  quickPromptText: { ...typography.bodySmall, color: colors.text },
  inputArea: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
    gap: spacing.xs,
    paddingTop: spacing.sm,
  },
  pendingImageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  pendingThumbWrapper: { position: 'relative' },
  pendingThumb: { width: 48, height: 48, borderRadius: borderRadius.sm },
  removePendingBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  removePendingText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  pendingLabel: { ...typography.caption, color: colors.textSecondary },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  attachBtn: { padding: spacing.sm, marginBottom: 2 },
  attachIcon: { fontSize: 22 },
  input: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
    color: colors.text,
    maxHeight: 120,
  },
  sendBtn: { marginBottom: 2 },
  sendBtnDisabled: { opacity: 0.5 },
  sendBtnGradient: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendIcon: { color: colors.background, fontSize: 18, fontWeight: '700' },
  generateBriefBanner: { marginHorizontal: spacing.md, marginBottom: spacing.sm, borderRadius: borderRadius.lg, overflow: 'hidden' },
  bannerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.accent + '44',
  },
  bannerEmoji: { fontSize: 18 },
  bannerText: { ...typography.bodySmall, color: colors.text, flex: 1 },
  bannerArrow: { color: colors.primary, fontWeight: '700', fontSize: 16 },
  imageModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.97)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageModalFull: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  imageModalClose: {
    position: 'absolute',
    top: 54,
    right: 20,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  imageModalCloseText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
