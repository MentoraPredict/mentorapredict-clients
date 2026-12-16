import type { ReactNode } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { colors, font, space } from '@/theme/tokens'
import { FailureNotice } from '../identity/FailureNotice'
import type { Loading } from './useLoad'

/** The waiting, the failure with a way to try again, or what was asked for. */
export function Loaded<T>({ query, label, children }: { query: Loading<T>; label: string; children: (data: T) => ReactNode }) {
  const { result, reload } = query
  if (!result) {
    return (
      <View style={styles.waiting} accessibilityLiveRegion="polite">
        <ActivityIndicator color={colors.brand} />
        <Text style={styles.text}>{label}</Text>
      </View>
    )
  }
  if (!result.ok) return <FailureNotice failure={result.failure} onRetry={reload} />
  return <>{children(result.data)}</>
}

const styles = StyleSheet.create({
  waiting: { alignItems: 'center', gap: space.md },
  text: { color: colors.inkSoft, fontSize: font.body },
})
