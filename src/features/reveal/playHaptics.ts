import { impactAsync, ImpactFeedbackStyle } from 'expo-haptics';

const STYLES = {
  light: ImpactFeedbackStyle.Light,
  medium: ImpactFeedbackStyle.Medium,
  heavy: ImpactFeedbackStyle.Heavy,
};
const GAP_MS = 130;

export type HapticStep = keyof typeof STYLES;

// One tap after the other.
export function playHaptics(steps: HapticStep[]) {
  steps.forEach((step, index) => setTimeout(() => impactAsync(STYLES[step]), index * GAP_MS));
}
