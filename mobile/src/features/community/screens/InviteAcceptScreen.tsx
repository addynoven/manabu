import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppTheme } from '../../../core/theme/useThemeStore';
import { normalizeInviteCode } from '../../../core/links/deepLinks';
import { useCommunityStore } from '../store/useCommunityStore';

type InviteStatus = 'idle' | 'sending' | 'sent' | 'failed';

export function InviteAcceptScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { code: rawCode } = useLocalSearchParams<{ code: string }>();
  const sendFriendRequest = useCommunityStore(state => state.sendFriendRequest);
  const [status, setStatus] = useState<InviteStatus>('idle');
  const [failureMessage, setFailureMessage] = useState('');

  const friendCode = normalizeInviteCode(String(rawCode ?? ''));

  const handleAccept = async () => {
    if (!friendCode) return;
    setStatus('sending');
    const result = await sendFriendRequest(friendCode);
    if (result.ok) {
      setStatus('sent');
      return;
    }
    setFailureMessage(result.error.message);
    setStatus('failed');
  };

  const goToFriends = () => router.replace('/friends');

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Friend invite</Text>
      {!friendCode && (
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          This invite link is not valid.
        </Text>
      )}
      {friendCode && status !== 'sent' && (
        <>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            Send a friend request to code {friendCode}?
          </Text>
          {status === 'failed' && (
            <Text style={[styles.body, { color: colors.error }]}>{failureMessage}</Text>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={handleAccept}
            disabled={status === 'sending'}
            style={[styles.button, { backgroundColor: colors.primary }]}
          >
            {status === 'sending' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Send request</Text>
            )}
          </Pressable>
        </>
      )}
      {status === 'sent' && (
        <Text style={[styles.body, { color: colors.textPrimary }]}>Request sent!</Text>
      )}
      <Pressable accessibilityRole="button" onPress={goToFriends} style={styles.secondary}>
        <Text style={[styles.body, { color: colors.primary }]}>Open friends</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  title: { fontSize: 22, fontWeight: '700' },
  body: { fontSize: 16, textAlign: 'center' },
  button: { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12, minWidth: 160, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  secondary: { padding: 12 },
});
