import { Text, View } from 'react-native';

export default function RevealScreen() {
  return (
    <View testID="reveal-placeholder" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 16, color: '#666' }}>Reveal coming soon</Text>
    </View>
  );
}
