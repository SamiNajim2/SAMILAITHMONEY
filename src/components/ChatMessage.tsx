import React from 'react';
import { View, Text, Image, StyleSheet, Pressable } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { ChatMessage as ChatMessageType } from '../types';
import { colors, borderRadius, spacing, typography } from '../theme';

interface ChatMessageProps {
  message: ChatMessageType;
  onImagePress?: (uri: string) => void;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatMessageComponent({ message, onImagePress }: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <Animated.View
      entering={FadeInUp.duration(300).springify()}
      style={[styles.container, isUser ? styles.userContainer : styles.aiContainer]}
    >
      {!isUser && (
        <View style={styles.avatarWrapper}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.avatar}
            resizeMode="cover"
          />
        </View>
      )}

      <View style={[styles.messageWrapper, isUser ? styles.userMessageWrapper : styles.aiMessageWrapper]}>
        {(message.imageUris ?? (message.imageUri ? [message.imageUri] : [])).map((uri) => (
          <Pressable key={uri} onPress={() => onImagePress?.(uri)}>
            <Image source={{ uri }} style={styles.messageImage} resizeMode="cover" />
          </Pressable>
        ))}

        {message.content ? (
          <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
            <Text style={[styles.messageText, isUser ? styles.userText : styles.aiText]}>
              {message.content}
            </Text>
          </View>
        ) : null}

        {message.generatedImageUrl ? (
          <Pressable onPress={() => onImagePress?.(message.generatedImageUrl!)}>
            <Image
              source={{ uri: message.generatedImageUrl }}
              style={styles.generatedImage}
              resizeMode="cover"
            />
          </Pressable>
        ) : null}

        <Text style={[styles.timestamp, isUser ? styles.userTimestamp : styles.aiTimestamp]}>
          {formatTime(message.timestamp)}
        </Text>
      </View>

      {isUser && <View style={styles.userAvatar}><Text style={styles.userAvatarText}>U</Text></View>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  userContainer: {
    justifyContent: 'flex-end',
  },
  aiContainer: {
    justifyContent: 'flex-start',
  },
  avatarWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    overflow: 'hidden',
    flexShrink: 0,
  },
  avatar: {
    width: 54,
    height: 54,
    marginTop: -9,
    marginLeft: -9,
  },
  avatarText: {
    color: colors.background,
    fontWeight: '700',
    fontSize: 14,
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  userAvatarText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  messageWrapper: {
    maxWidth: '75%',
    gap: 4,
  },
  userMessageWrapper: {
    alignItems: 'flex-end',
  },
  aiMessageWrapper: {
    alignItems: 'flex-start',
  },
  bubble: {
    padding: spacing.md,
    borderRadius: borderRadius.lg,
  },
  userBubble: {
    backgroundColor: colors.accent,
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    backgroundColor: colors.aiBubble,
    borderBottomLeftRadius: 4,
  },
  messageText: {
    ...typography.body,
    lineHeight: 22,
  },
  userText: {
    color: '#fff',
  },
  aiText: {
    color: colors.text,
  },
  messageImage: {
    width: 220,
    height: 160,
    borderRadius: borderRadius.md,
    marginBottom: 4,
  },
  generatedImage: {
    width: 260,
    height: 180,
    borderRadius: borderRadius.lg,
    marginTop: 4,
  },
  timestamp: {
    ...typography.caption,
    marginTop: 2,
  },
  userTimestamp: {
    color: colors.textMuted,
    textAlign: 'right',
  },
  aiTimestamp: {
    color: colors.textMuted,
  },
});
