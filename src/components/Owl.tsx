import Svg, { Circle, Path, Polygon } from 'react-native-svg';

import { Brand } from '@/constants/theme';

// The owl house from the app icon, traced on its 1024 grid and cropped to the house.
const ROOF = '225,860 225,450 360,262 512,410 664,262 799,450 799,860';

/**
 * Heimvis' mark: a gold line house whose roof is the owl's ears.
 * `awake` has round eyes; `sleepy` has closed eyes (used when there is nothing to do).
 * The inside is filled with night blue so the white eyes read on any background.
 */
export function OwlMark({
  size = 44,
  mood = 'awake',
  line = Brand.gold,
  fill = Brand.night,
  eye = Brand.eye,
  label,
}: {
  size?: number;
  mood?: 'awake' | 'sleepy';
  line?: string;
  fill?: string;
  eye?: string;
  /** Accessible name; leave out when the mark is decorative. */
  label?: string;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="190 225 645 670"
      aria-label={label}
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}>
      <Polygon points={ROOF} fill={fill} stroke={line} strokeWidth={50} strokeLinejoin="round" />
      {mood === 'awake' ? (
        <>
          <Circle cx={397} cy={573} r={79} fill="none" stroke={eye} strokeWidth={52} />
          <Circle cx={627} cy={573} r={79} fill="none" stroke={eye} strokeWidth={52} />
        </>
      ) : (
        <>
          <Path d="M 335 565 A 64 64 0 0 0 459 565" fill="none" stroke={eye} strokeWidth={40} strokeLinecap="round" />
          <Path d="M 565 565 A 64 64 0 0 0 689 565" fill="none" stroke={eye} strokeWidth={40} strokeLinecap="round" />
        </>
      )}
      <Path d="M 488 694 L 512 736 L 536 694" fill="none" stroke={eye} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** The roof line alone (owl ears), as a thin gold motif under headers. */
export function RoofLine({ width = 64, color = Brand.gold }: { width?: number; color?: string }) {
  return (
    <Svg width={width} height={width * 0.32} viewBox="0 0 100 32" aria-hidden>
      <Path d="M 3 29 L 24 4 L 50 26 L 76 4 L 97 29" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
