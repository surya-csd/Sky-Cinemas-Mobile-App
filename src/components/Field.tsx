import { Eye, EyeOff } from 'lucide-react-native'
import { useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, TextInput, View, type KeyboardTypeOptions } from 'react-native'
import { Text } from '@/components/Text'
import { colors, radius, space, type } from '@/theme'

interface Props {
  label: string
  value: string
  onChangeText: (value: string) => void
  icon?: ReactNode
  placeholder?: string
  secure?: boolean
  keyboardType?: KeyboardTypeOptions
  autoCapitalize?: 'none' | 'words'
  maxLength?: number
  error?: string
  hint?: string
  onSubmit?: () => void
  editable?: boolean
}

/** A labelled text field in the app's glass style, with an inline error and a show/hide toggle for passwords. */
export function Field({ label, value, onChangeText, icon, placeholder, secure = false, keyboardType, autoCapitalize = 'none', maxLength, error, hint, onSubmit, editable = true }: Props) {
  const [hidden, setHidden] = useState(secure)
  const [focus, setFocus] = useState(false)
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, focus && styles.focus, error ? styles.bad : null]}>
        {icon}
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textFaint}
          editable={editable}
          secureTextEntry={hidden}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          maxLength={maxLength}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onSubmitEditing={onSubmit}
          style={styles.input}
        />
        {secure ? (
          <Pressable accessibilityRole="button" accessibilityLabel={hidden ? 'Show password' : 'Hide password'} hitSlop={10} onPress={() => setHidden(!hidden)}>
            {hidden ? <Eye size={18} color={colors.textMuted} /> : <EyeOff size={18} color={colors.textMuted} />}
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  label: { ...type.label, color: colors.textMuted, textTransform: 'uppercase' },
  box: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 50, paddingHorizontal: space[3], borderRadius: radius.md, backgroundColor: colors.field, borderWidth: 1, borderColor: colors.border },
  focus: { borderColor: colors.cyan },
  bad: { borderColor: colors.coral },
  input: { flex: 1, color: colors.text, fontSize: 15, fontFamily: 'Manrope-Medium', paddingVertical: 10 },
  error: { ...type.small, color: colors.coral },
  hint: { ...type.small, color: colors.textFaint },
})
