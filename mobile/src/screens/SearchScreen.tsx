import { useRouter, type Href } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import { Alert } from '@/components/molecules/Alert'
import { AppTile } from '@/components/molecules/AppTile'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { searchOptions } from '@/navigation/search'
import { colors, font } from '@/theme/tokens'
import { useSession, useSessionContext } from '@/workspace/SessionContext'
import { Shell } from './Shell'

export function SearchScreen() {
  const router = useRouter()
  const { role, claims } = useSession()
  const { activeModules } = useSessionContext()
  const [query, setQuery] = useState('')
  const results = searchOptions(role, query, claims.idp, activeModules)

  return (
    <Shell screenKey="search" tab="search" trail={[{ label: 'Buscar' }]}>
      <PageHeader title="Buscar" lead="Encuentre una aplicación u opción de su rol." />
      <TextField label="Texto a buscar" value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" />
      {query.trim() !== '' && results.length === 0 && <Alert tone="info" title="Sin resultados" body="Ninguna opción coincide con ese texto." />}
      {results.map((option) => (
        <AppTile
          key={option.href}
          label={option.label}
          description={option.description}
          icon={option.icon}
          note={option.note}
          onPress={() => router.replace(option.href as Href)}
        />
      ))}
      <Text style={styles.limit}>Todavía no es posible buscar personas, comunicados ni documentos.</Text>
    </Shell>
  )
}

const styles = StyleSheet.create({
  limit: { color: colors.inkSoft, fontSize: font.small },
})
