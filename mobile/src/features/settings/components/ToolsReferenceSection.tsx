import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../../../core/theme/useThemeStore';
import { styles } from './settingsStyles';

export function ToolsReferenceSection() {
  const router = useRouter();
  const { colors } = useAppTheme();
  return (
    <>
        {/* Tools & Reference */}
        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
          Tools & Reference
        </Text>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Pressable
            style={styles.row}
            onPress={() => router.push('/academy')}
          >
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                📚 Kana Academy & Guides (学堂)
              </Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                5 comprehensive guides: Hiragana, Katakana, Kanji & Particles
              </Text>
            </View>
            <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
          </Pressable>

          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <Pressable
            style={styles.row}
            onPress={() => router.push('/resources')}
          >
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                🌐 Resource Vault (推薦集)
              </Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                25+ verified apps, textbooks, podcasts & immersion tools
              </Text>
            </View>
            <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
          </Pressable>

          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <Pressable
            style={styles.row}
            onPress={() => router.push('/cloze')}
          >
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                穴 Cloze Grammar Drills (穴埋め)
              </Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                Contextual sentence completion & particle practice
              </Text>
            </View>
            <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
          </Pressable>

          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <Pressable
            style={styles.row}
            onPress={() => router.push('/conjugator')}
          >
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                🎌 Verb Conjugator (活用形)
              </Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                Search & drill 30+ Japanese verb forms
              </Text>
            </View>
            <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
          </Pressable>

          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <Pressable
            style={styles.row}
            onPress={() => router.push('/arcade')}
          >
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                🎮 Arcade & Zen Pavilion (遊楽道場)
              </Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                Zen Breathing, Kana Wordle, Memory Tiles & Kana Rain
              </Text>
            </View>
            <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
          </Pressable>

          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <Pressable
            style={styles.row}
            onPress={() => router.push('/dev-cards')}
          >
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: colors.primary }]}>
                🧪 Dev Cards Gallery (カードプレビュー)
              </Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                Live gallery of all Correct & Incorrect evaluation cards
              </Text>
            </View>
            <Text style={[styles.chevron, { color: colors.primary }]}>›</Text>
          </Pressable>
        </View>
    </>
  );
}
