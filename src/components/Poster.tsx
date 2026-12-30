import { useState } from 'react'
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { colors, radius } from '@/theme'
import { Skeleton } from './Skeleton'

const fallback = require('@/assets/poster-fallback.webp')

/** A portrait poster at the film's true 2:3 shape (never stretched): skeleton while loading, the SKY fallback if the file fails. */
export function Poster({ uri, width, radiusSize = radius.md, style }: { uri: string | null | undefined; width: number; radiusSize?: number; style?: StyleProp<ViewStyle> }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>(uri ? 'loading' : 'failed')
  const height = Math.round(width * 1.5)
  return (
    <View style={[styles.frame, { width, height, borderRadius: radiusSize }, style]}>
      {state === 'loading' && <Skeleton width={width} height={height} round={radiusSize} style={StyleSheet.absoluteFill} />}
      <Image
        accessibilityIgnoresInvertColors
        source={state === 'failed' || !uri ? fallback : { uri }}
        resizeMode="cover"
        style={{ width, height }}
        onLoad={() => setState((s) => (s === 'failed' ? s : 'ready'))}
        onError={() => setState('failed')}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
})
