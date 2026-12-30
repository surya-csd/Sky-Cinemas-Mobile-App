import { StyleSheet, Text as RNText, type TextProps } from 'react-native'

/** Weight -> the bundled Manrope file (the website's body font). Android picks a font file per weight, so the family name carries it. */
const families: Record<string, string> = {
  '100': 'Manrope-Regular',
  '200': 'Manrope-Regular',
  '300': 'Manrope-Regular',
  '400': 'Manrope-Regular',
  normal: 'Manrope-Regular',
  '500': 'Manrope-Medium',
  '600': 'Manrope-SemiBold',
  '700': 'Manrope-Bold',
  bold: 'Manrope-Bold',
  '800': 'Manrope-ExtraBold',
  '900': 'Manrope-ExtraBold',
}

/** The app's Text: the same as react-native's, in the website's font on every device, whatever font the phone itself uses. */
export function Text({ style, ...props }: TextProps) {
  const flat = StyleSheet.flatten(style) ?? {}
  const fontFamily = flat.fontFamily ?? families[String(flat.fontWeight ?? '400')] ?? 'Manrope-Regular'
  // The weight is already in the file, so it is cleared: a second synthetic bold would be drawn on top.
  return <RNText {...props} style={[flat, { fontFamily, fontWeight: 'normal' }]} />
}
