import { AppText } from '@/components/AppText';
import { Icon, type IconName } from '@/components/Icon';
import type { ColorName } from '@/theme';

import { KEY } from './keyLook';

type Props = {
  icon: IconName;
  big?: boolean;
  label: string;
  color: ColorName;
  labelColor?: ColorName;
};

// What stands on a grade key. The tick and the cross of a result are bigger than the arrow.
export function KeyLabel({ icon, big = false, label, color, labelColor = color }: Props) {
  return (
    <>
      <Icon name={icon} size={big ? 38 : 30} strokeWidth={big ? 3.8 : 3.2} color={color} />
      {/* Three words share one row, so they grow little. */}
      <AppText
        weight="extraBold"
        color={labelColor}
        maxFontSizeMultiplier={KEY.maxFontScale}
        numberOfLines={1}
        style={{ fontSize: 19, lineHeight: 27, letterSpacing: -0.3 }}
      >
        {label}
      </AppText>
    </>
  );
}
