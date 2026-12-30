import { createContext, useContext, useRef, type ReactNode } from 'react'
import { Animated, Image, StatusBar, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native'
import { colors } from '@/theme'

const atmosphere = require('@/assets/bg-theme.png')
const ART = { width: 1024, height: 3646 }

/** Vertical scroll position of the screen's main list; the starry background follows it. */
export const ScrollBgContext = createContext<Animated.Value | null>(null)
export const useScrollBg = () => useContext(ScrollBgContext)

/**
 * Every screen sits on the starry night background. The artwork is a tall strip, drawn at full width, and it scrolls with the
 * content (a little slower, for depth) so the whole picture is seen as you move down the page.
 */
export function Screen({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { width, height } = useWindowDimensions()
  const scrollY = useRef(new Animated.Value(0)).current
  const artH = Math.round((width * ART.height) / ART.width)
  // The artwork is repeated (every second copy mirrored, so the joins are seamless) and follows the page at half speed, so it
  // keeps moving however long the list is.
  const copies = 5
  const travel = artH * copies - height
  const translateY = scrollY.interpolate({ inputRange: [0, travel * 2], outputRange: [0, -travel], extrapolate: 'clamp' })
  return (
    <ScrollBgContext.Provider value={scrollY}>
      <View style={styles.root}>
        <StatusBar barStyle="light-content" />
        <Animated.View pointerEvents="none" style={[styles.art, { width, height: artH * copies, transform: [{ translateY }] }]}>
          {Array.from({ length: copies }, (_, i) => (
            <Image key={i} source={atmosphere} resizeMode="stretch" style={{ width, height: artH, transform: [{ scaleY: i % 2 ? -1 : 1 }] }} />
          ))}
        </Animated.View>
        <View style={[styles.content, style]}>{children}</View>
      </View>
    </ScrollBgContext.Provider>
  )
}


const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgDeep, overflow: 'hidden' },
  art: { position: 'absolute', top: 0, left: 0 },
  content: { flex: 1 },
})
