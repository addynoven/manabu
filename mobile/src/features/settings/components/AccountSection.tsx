import React, { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, Share, Text, View } from 'react-native';
import { useAppTheme } from '../../../core/theme/useThemeStore';
import { privacyPolicyUrl, buildInviteShareMessage } from '../../../core/links/deepLinks';
import { deleteAccount } from '../../auth/services/accountDeletion';
import { useCommunityStore } from '../../community/store/useCommunityStore';
import { styles } from './settingsStyles';

export function AccountSection() {
  const { colors } = useAppTheme();
  const friendCode = useCommunityStore(state => state.myFriendCode);
  const [isDeleting, setIsDeleting] = useState(false);

  const openPrivacyPolicy = () => {
    Linking.openURL(privacyPolicyUrl()).catch(() =>
      Alert.alert('Could not open link', privacyPolicyUrl()),
    );
  };

  const shareInvite = () => {
    if (!friendCode) return;
    Share.share({ message: buildInviteShareMessage(friendCode) }).catch(() => {});
  };

  const runDeletion = async () => {
    setIsDeleting(true);
    const result = await deleteAccount();
    setIsDeleting(false);
    if (result.status === 'server_failed') {
      Alert.alert('Deletion failed', result.message);
    } else if (result.status === 'reauth_required') {
      Alert.alert(
        'Almost done',
        'Your data was deleted. Sign in again once to finish removing your login, then delete the account again.',
      );
    }
  };

  const confirmDeletion = () =>
    Alert.alert(
      'Delete account?',
      'This permanently deletes your profile, friends, scores and review history from our servers and this device. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete forever', style: 'destructive', onPress: runDeletion },
      ],
    );

  return (
    <>
      <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>Account & Privacy</Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {friendCode && (
          <>
            <Pressable style={styles.row} onPress={shareInvite} accessibilityRole="button">
              <View style={styles.rowText}>
                <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>Invite a friend</Text>
                <Text style={[styles.rowSub, { color: colors.textSecondary }]}>Share your friend link</Text>
              </View>
              <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
            </Pressable>
            <View style={[styles.separator, { backgroundColor: colors.border }]} />
          </>
        )}
        <Pressable style={styles.row} onPress={openPrivacyPolicy} accessibilityRole="link">
          <View style={styles.rowText}>
            <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>Privacy policy</Text>
          </View>
          <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
        </Pressable>
        <View style={[styles.separator, { backgroundColor: colors.border }]} />
        <Pressable
          style={styles.row}
          onPress={confirmDeletion}
          disabled={isDeleting}
          accessibilityRole="button"
        >
          <View style={styles.rowText}>
            <Text style={[styles.rowLabel, { color: colors.error }]}>Delete account</Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
              Permanently erase your data
            </Text>
          </View>
          {isDeleting && <ActivityIndicator color={colors.error} />}
        </Pressable>
      </View>
    </>
  );
}
