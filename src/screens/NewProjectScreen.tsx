import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Animated, { FadeInDown, SlideInRight } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, RoomType, ROOM_TYPE_LABELS, ROOM_TYPE_ICONS } from '../types';
import { useProjectStore } from '../store/projectStore';
import { analyzeRoom } from '../services/openai';
import AnimatedButton from '../components/AnimatedButton';
import { colors, gradients, spacing, typography, borderRadius } from '../theme';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'NewProject'>;
};

const ROOM_TYPES: RoomType[] = [
  'living_room', 'bedroom', 'kitchen', 'bathroom', 'dining_room',
  'office', 'garage', 'garden', 'rooftop', 'outdoor', 'other',
];

export default function NewProjectScreen({ navigation }: Props) {
  const { createProject, updateProject } = useProjectStore();

  const [step, setStep] = useState<1 | 2>(1);
  const [selectedRoom, setSelectedRoom] = useState<RoomType | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [additionalFiles, setAdditionalFiles] = useState<string[]>([]);
  const [projectName, setProjectName] = useState('');
  const [dimensions, setDimensions] = useState({ width: '', length: '', height: '', unit: 'ft' as 'ft' | 'm' });
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const pickImage = useCallback(async (source: 'camera' | 'gallery') => {
    if (source === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Camera access is needed to take a photo.');
        return;
      }
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Photo library access is needed to select a photo.');
        return;
      }
    }

    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  }, []);

  const pickDocument = useCallback(() => {
    Alert.alert('Add Reference Files', 'Choose a source', [
      {
        text: 'Photo Library',
        onPress: async () => {
          const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (status !== 'granted') {
            Alert.alert('Permission Required', 'Photo library access is needed to select photos.');
            return;
          }
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.85,
            allowsMultipleSelection: true,
          });
          if (!result.canceled) {
            setAdditionalFiles((prev) => [...prev, ...result.assets.map((a) => a.uri)]);
          }
        },
      },
      {
        text: 'Files (PDF)',
        onPress: async () => {
          const result = await DocumentPicker.getDocumentAsync({
            type: ['application/pdf'],
            multiple: true,
          });
          if (!result.canceled) {
            setAdditionalFiles((prev) => [...prev, ...result.assets.map((a) => a.uri)]);
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }, []);

  const handlePickImage = () => {
    Alert.alert('Upload Space Photo', 'Choose a source', [
      { text: 'Camera', onPress: () => pickImage('camera') },
      { text: 'Photo Library', onPress: () => pickImage('gallery') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const canProceedStep1 = selectedRoom !== null;

  const handleContinue = async () => {
    if (step === 1) {
      setStep(2);
      return;
    }

    if (!selectedRoom) return;

    setIsAnalyzing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const name = projectName.trim() || `My ${ROOM_TYPE_LABELS[selectedRoom]}`;
    const project = createProject(selectedRoom, name);

    if (imageUri) {
      updateProject(project.id, { originalImageUri: imageUri, additionalFiles });
    }

    let analysis = '';
    if (imageUri) {
      try {
        analysis = await analyzeRoom(imageUri, selectedRoom);
      } catch (e) {
        analysis = `This is a ${ROOM_TYPE_LABELS[selectedRoom]} that the user wants to redesign.`;
      }
    } else {
      analysis = `This is a ${ROOM_TYPE_LABELS[selectedRoom]} that the user wants to redesign. No photo was provided.`;
    }

    const hasDims = dimensions.width || dimensions.length || dimensions.height;
    const dimData = hasDims
      ? {
          width: dimensions.width ? parseFloat(dimensions.width) : undefined,
          length: dimensions.length ? parseFloat(dimensions.length) : undefined,
          height: dimensions.height ? parseFloat(dimensions.height) : undefined,
          unit: dimensions.unit,
        }
      : undefined;

    updateProject(project.id, {
      roomAnalysis: analysis,
      dimensions: dimData,
      status: 'chatting',
    });

    setIsAnalyzing(false);
    navigation.replace('Chatbot', { projectId: project.id });
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => (step === 2 ? setStep(1) : navigation.goBack())} style={styles.backBtn}>
            <Text style={styles.backIcon}>←</Text>
          </Pressable>
          <Text style={styles.headerTitle}>New Project</Text>
          <View style={styles.stepIndicator}>
            <View style={[styles.stepDot, step >= 1 && styles.stepDotActive]} />
            <View style={[styles.stepLine, step === 2 && styles.stepLineActive]} />
            <View style={[styles.stepDot, step === 2 && styles.stepDotActive]} />
          </View>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 1 ? (
            <Animated.View entering={SlideInRight.duration(350)} style={styles.stepContent}>
              <Text style={styles.stepLabel}>STEP 1 OF 2</Text>
              <Text style={styles.stepTitle}>Select Your Space</Text>
              <Text style={styles.stepSubtitle}>What type of space do you want to redesign?</Text>

              <View style={styles.roomGrid}>
                {ROOM_TYPES.map((room, i) => (
                  <Animated.View key={room} entering={FadeInDown.delay(i * 40)}>
                    <Pressable
                      style={[styles.roomCard, selectedRoom === room && styles.roomCardSelected]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setSelectedRoom(room);
                      }}
                    >
                      {selectedRoom === room && (
                        <LinearGradient
                          colors={gradients.primary as any}
                          style={StyleSheet.absoluteFill}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                        />
                      )}
                      <Text style={styles.roomIcon}>{ROOM_TYPE_ICONS[room]}</Text>
                      <Text style={[styles.roomLabel, selectedRoom === room && styles.roomLabelSelected]}>
                        {ROOM_TYPE_LABELS[room]}
                      </Text>
                    </Pressable>
                  </Animated.View>
                ))}
              </View>
            </Animated.View>
          ) : (
            <Animated.View entering={SlideInRight.duration(350)} style={styles.stepContent}>
              <Text style={styles.stepLabel}>STEP 2 OF 2</Text>
              <Text style={styles.stepTitle}>Upload Your Space</Text>
              <Text style={styles.stepSubtitle}>
                Add a photo, dimensions, and any reference files (all optional but recommended)
              </Text>

              <Animated.View entering={FadeInDown.delay(100)} style={styles.section}>
                <Text style={styles.sectionLabel}>PROJECT NAME (OPTIONAL)</Text>
                <TextInput
                  style={styles.textInput}
                  value={projectName}
                  onChangeText={setProjectName}
                  placeholder={`My ${selectedRoom ? ROOM_TYPE_LABELS[selectedRoom] : 'Room'}`}
                  placeholderTextColor={colors.textMuted}
                  returnKeyType="done"
                />
              </Animated.View>

              <Animated.View entering={FadeInDown.delay(150)} style={styles.section}>
                <Text style={styles.sectionLabel}>SPACE PHOTO</Text>
                {imageUri ? (
                  <View style={styles.imagePreviewContainer}>
                    <Image source={{ uri: imageUri }} style={styles.imagePreview} resizeMode="cover" />
                    <Pressable style={styles.changeImageBtn} onPress={handlePickImage}>
                      <Text style={styles.changeImageText}>Change Photo</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Pressable style={styles.uploadBox} onPress={handlePickImage}>
                    <Text style={styles.uploadIcon}>📷</Text>
                    <Text style={styles.uploadTitle}>Upload Space Photo</Text>
                    <Text style={styles.uploadSubtitle}>Camera or photo library</Text>
                  </Pressable>
                )}
              </Animated.View>

              <Animated.View entering={FadeInDown.delay(200)} style={styles.section}>
                <Text style={styles.sectionLabel}>DIMENSIONS (OPTIONAL)</Text>
                <View style={styles.dimRow}>
                  <View style={styles.dimField}>
                    <Text style={styles.dimLabel}>Width</Text>
                    <TextInput
                      style={styles.dimInput}
                      value={dimensions.width}
                      onChangeText={(v) => setDimensions((d) => ({ ...d, width: v }))}
                      placeholder="0"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <View style={styles.dimField}>
                    <Text style={styles.dimLabel}>Length</Text>
                    <TextInput
                      style={styles.dimInput}
                      value={dimensions.length}
                      onChangeText={(v) => setDimensions((d) => ({ ...d, length: v }))}
                      placeholder="0"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <View style={styles.dimField}>
                    <Text style={styles.dimLabel}>Height</Text>
                    <TextInput
                      style={styles.dimInput}
                      value={dimensions.height}
                      onChangeText={(v) => setDimensions((d) => ({ ...d, height: v }))}
                      placeholder="0"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <View style={styles.dimField}>
                    <Text style={styles.dimLabel}>Unit</Text>
                    <Pressable
                      style={styles.unitToggle}
                      onPress={() => setDimensions((d) => ({ ...d, unit: d.unit === 'ft' ? 'm' : 'ft' }))}
                    >
                      <Text style={styles.unitText}>{dimensions.unit}</Text>
                    </Pressable>
                  </View>
                </View>
              </Animated.View>

              <Animated.View entering={FadeInDown.delay(250)} style={styles.section}>
                <Text style={styles.sectionLabel}>FLOOR PLAN / REFERENCE FILES (OPTIONAL)</Text>
                <Pressable style={styles.fileUploadBtn} onPress={pickDocument}>
                  <Text style={styles.fileUploadIcon}>📎</Text>
                  <Text style={styles.fileUploadText}>
                    {additionalFiles.length > 0 ? `${additionalFiles.length} file(s) added` : 'Add PDFs or images'}
                  </Text>
                </Pressable>
              </Animated.View>
            </Animated.View>
          )}

          <View style={{ height: 120 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      <SafeAreaView edges={['bottom']} style={styles.bottomBar}>
        <AnimatedButton
          label={step === 1 ? 'Continue' : isAnalyzing ? 'Analyzing Space...' : 'Start Design Session'}
          onPress={handleContinue}
          variant="primary"
          loading={isAnalyzing}
          disabled={step === 1 ? !canProceedStep1 : false}
          style={styles.continueBtn}
        />
      </SafeAreaView>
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
  headerTitle: { ...typography.h4, color: colors.text },
  stepIndicator: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stepDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  stepDotActive: { backgroundColor: colors.primary },
  stepLine: { width: 20, height: 2, backgroundColor: colors.border },
  stepLineActive: { backgroundColor: colors.primary },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg },
  stepContent: { gap: spacing.lg },
  stepLabel: { ...typography.label, color: colors.primary },
  stepTitle: { ...typography.h2, color: colors.text },
  stepSubtitle: { ...typography.body, color: colors.textSecondary },
  roomGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  roomCard: {
    width: 100,
    height: 90,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
  },
  roomCardSelected: {
    borderColor: colors.primary,
  },
  roomIcon: { fontSize: 28 },
  roomLabel: { ...typography.caption, color: colors.textSecondary, textAlign: 'center', fontWeight: '600' },
  roomLabelSelected: { color: colors.background, fontWeight: '700' },
  section: { gap: spacing.sm },
  sectionLabel: { ...typography.label, color: colors.textSecondary },
  textInput: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...typography.body,
    color: colors.text,
  },
  uploadBox: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  uploadIcon: { fontSize: 40 },
  uploadTitle: { ...typography.h4, color: colors.text },
  uploadSubtitle: { ...typography.bodySmall, color: colors.textSecondary },
  imagePreviewContainer: { borderRadius: borderRadius.lg, overflow: 'hidden', position: 'relative' },
  imagePreview: { width: '100%', height: 220, borderRadius: borderRadius.lg },
  changeImageBtn: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  changeImageText: { ...typography.caption, color: '#fff', fontWeight: '600' },
  dimRow: { flexDirection: 'row', gap: spacing.sm },
  dimField: { flex: 1, gap: 6 },
  dimLabel: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  dimInput: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    ...typography.body,
    color: colors.text,
    textAlign: 'center',
  },
  unitToggle: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.primary,
    padding: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitText: { ...typography.body, color: colors.primary, fontWeight: '700' },
  fileUploadBtn: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  fileUploadIcon: { fontSize: 20 },
  fileUploadText: { ...typography.body, color: colors.textSecondary },
  bottomBar: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  continueBtn: { width: '100%' },
});
