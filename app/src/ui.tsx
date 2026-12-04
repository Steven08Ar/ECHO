import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

export const colors = { bg: '#F5F6FA', card: '#FFFFFF', text: '#161A2B', muted: '#5D6478', primary: '#3B3FD8', danger: '#B3261E', warn: '#FFF1CC' };

export function Screen({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">
      <View style={s.column}>{children}</View>
    </ScrollView>
  );
}
export const Card = ({ children }: { children: ReactNode }) => <View style={s.card}>{children}</View>;
export const Title = ({ children }: { children: ReactNode }) => <Text style={s.title}>{children}</Text>;
export const Muted = ({ children }: { children: ReactNode }) => <Text style={s.muted}>{children}</Text>;
export const Body = ({ children }: { children: ReactNode }) => <Text style={s.body}>{children}</Text>;
export const ErrorText = ({ children }: { children: ReactNode }) =>
  children ? <Text accessibilityRole="alert" style={s.error}>{children}</Text> : null;
export const Warning = ({ children }: { children: ReactNode }) => <View style={s.warn}><Text style={s.body}>{children}</Text></View>;

export function Button({ label, onPress, busy, secondary, disabled }:
  { label: string; onPress: () => void; busy?: boolean; secondary?: boolean; disabled?: boolean }) {
  const off = busy || disabled;
  return (
    <Pressable accessibilityRole="button" disabled={off} onPress={onPress}
      style={[s.button, secondary && s.secondary, off && { opacity: 0.5 }]}>
      {busy ? <ActivityIndicator color={secondary ? colors.primary : '#fff'} />
        : <Text style={[s.buttonText, secondary && { color: colors.primary }]}>{label}</Text>}
    </Pressable>
  );
}

export const Input = (props: TextInputProps) => (
  <TextInput placeholderTextColor={colors.muted} accessibilityLabel={props.placeholder}
    {...props} style={[s.input, props.multiline && { minHeight: 80, textAlignVertical: 'top' }]} />
);

const s = StyleSheet.create({
  screen: { padding: 16, alignItems: 'center' },
  column: { width: '100%', maxWidth: 640, gap: 12 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, gap: 10 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
  error: { color: colors.danger, fontSize: 14 },
  warn: { backgroundColor: colors.warn, borderRadius: 10, padding: 12 },
  button: { backgroundColor: colors.primary, borderRadius: 10, padding: 13, alignItems: 'center' },
  secondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.primary },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  input: { borderWidth: 1, borderColor: '#D5D8E3', borderRadius: 10, padding: 12, fontSize: 15, color: colors.text, backgroundColor: '#fff' },
});
