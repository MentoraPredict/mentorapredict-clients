import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { createServices } from '@/auth/createSession'
import { SessionProvider } from '@/workspace/SessionContext'

export default function RootLayout() {
  const [services] = useState(createServices)
  return (
    <SafeAreaProvider>
      <SessionProvider services={services}>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }} />
      </SessionProvider>
    </SafeAreaProvider>
  )
}
