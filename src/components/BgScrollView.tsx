import { forwardRef, type ComponentRef } from 'react'
import { Animated, ScrollView as RNScrollView, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewProps } from 'react-native'
import { useScrollBg } from '@/components/Screen'

/** A ScrollView that moves the screen's starry background as it scrolls. Horizontal lists are left alone. */
export const ScrollView = forwardRef<ComponentRef<typeof RNScrollView>, ScrollViewProps>(function ScrollView(props, ref) {
  const scrollY = useScrollBg()
  if (props.horizontal || !scrollY) return <RNScrollView ref={ref as never} {...props} />
  const { onScroll, scrollEventThrottle, ...rest } = props
  return (
    <Animated.ScrollView
      ref={ref as never}
      {...rest}
      scrollEventThrottle={scrollEventThrottle ?? 16}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
        listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => onScroll?.(e),
      })}
    />
  )
})
