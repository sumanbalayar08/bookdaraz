import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/**
 * Vector artwork used in place of bitmaps / emoji / icon fonts so it stays sharp at any density.
 * Brand marks use the official paths and colors.
 */

/** Official multicolor Google "G" (as used on Google Sign-In buttons). */
export function GoogleIcon({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel="Google">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

/** Official WhatsApp glyph. */
export function WhatsAppIcon({ size = 18, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityLabel="WhatsApp">
      <Path
        fill={color}
        d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"
      />
    </Svg>
  );
}

/** BookDaraz brand mark: teal rounded square with an open book. */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel="BookDaraz">
      <Rect width="48" height="48" rx="12" fill="#0F766E" />
      <Path d="M24 15.5c-3.2-2.2-7.4-3-11.5-2.5v20.5c4.1-.5 8.3.3 11.5 2.5V15.5z" fill="#FFFFFF" />
      <Path d="M24 15.5c3.2-2.2 7.4-3 11.5-2.5v20.5c-4.1-.5-8.3.3-11.5 2.5V15.5z" fill="#CCFBF1" />
      <Path d="M24 15.5V36" stroke="#0F766E" strokeWidth="1.5" strokeLinecap="round" />
    </Svg>
  );
}

/** Placeholder cover for books without a photo. Scales to fill its container. */
export function BookPlaceholder() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 120 160" preserveAspectRatio="xMidYMid slice" accessibilityLabel="No photo">
      <Rect width="120" height="160" fill="#F0FDFA" />
      <Rect x="34" y="42" width="52" height="70" rx="4" fill="#99F6E4" />
      <Rect x="34" y="42" width="8" height="70" rx="2" fill="#2DD4BF" />
      <Rect x="48" y="56" width="30" height="4" rx="2" fill="#0F766E" opacity="0.5" />
      <Rect x="48" y="66" width="22" height="4" rx="2" fill="#0F766E" opacity="0.35" />
      <Path d="M34 108h52v4a4 4 0 01-4 4H38a4 4 0 01-4-4v-4z" fill="#5EEAD4" />
    </Svg>
  );
}

/** Empty-state illustration: stack of books. */
export function EmptyBooksArt({ size = 96 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96">
      <Circle cx="48" cy="48" r="46" fill="#F0FDFA" />
      <Rect x="24" y="58" width="48" height="10" rx="2" fill="#14B8A6" />
      <Rect x="28" y="47" width="42" height="10" rx="2" fill="#5EEAD4" />
      <Rect x="22" y="36" width="46" height="10" rx="2" fill="#0F766E" />
      <Rect x="27" y="39" width="20" height="2.5" rx="1.25" fill="#FFFFFF" opacity="0.7" />
      <Rect x="33" y="50" width="16" height="2.5" rx="1.25" fill="#0F766E" opacity="0.5" />
      <Rect x="29" y="61" width="22" height="2.5" rx="1.25" fill="#FFFFFF" opacity="0.7" />
    </Svg>
  );
}

/** Default avatar: person silhouette on brand tint. */
export function AvatarPlaceholder({ size = 64 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="Profile photo">
      <Circle cx="32" cy="32" r="32" fill="#CCFBF1" />
      <Circle cx="32" cy="25" r="11" fill="#14B8A6" />
      <Path d="M12 54c2.6-10 10.6-16 20-16s17.4 6 20 16a31.8 31.8 0 01-40 0z" fill="#0F766E" />
    </Svg>
  );
}

/** Generic image mock (mountains + sun), for empty upload slots like banners. */
export function ImagePlaceholder() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 200 90" preserveAspectRatio="xMidYMid slice" accessibilityLabel="No image">
      <Rect width="200" height="90" fill="#F0FDFA" />
      <Circle cx="150" cy="28" r="10" fill="#5EEAD4" />
      <Path d="M0 90l55-45 30 24 25-18 90 39z" fill="#99F6E4" />
      <Path d="M0 90l40-28 35 28z" fill="#2DD4BF" />
    </Svg>
  );
}


/** Home hero art: a stack of colourful books with an open book on top and a small plant. */
export function HeroBooksArt({ width = 150 }: { width?: number }) {
  const h = width * 0.9;
  return (
    <Svg width={width} height={h} viewBox="0 0 160 144" accessibilityLabel="Books">
      <Ellipse cx="80" cy="134" rx="62" ry="7" fill="#000" opacity="0.12" />
      {/* plant */}
      <Rect x="122" y="104" width="22" height="26" rx="5" fill="#FDE68A" />
      <Path d="M133 104c-2-14 4-22 12-26-1 10-4 18-12 26z" fill="#34D399" />
      <Path d="M133 104c0-12-6-20-14-22 1 10 5 17 14 22z" fill="#10B981" />
      {/* book stack */}
      <Rect x="20" y="108" width="98" height="20" rx="4" fill="#F97316" />
      <Rect x="20" y="108" width="10" height="20" rx="3" fill="#EA580C" />
      <Rect x="38" y="115" width="40" height="4" rx="2" fill="#FFF7ED" opacity="0.9" />
      <Rect x="28" y="88" width="90" height="20" rx="4" fill="#FFFFFF" />
      <Rect x="28" y="88" width="10" height="20" rx="3" fill="#CCFBF1" />
      <Rect x="46" y="95" width="46" height="4" rx="2" fill="#0F766E" opacity="0.7" />
      <Rect x="16" y="68" width="96" height="20" rx="4" fill="#FACC15" />
      <Rect x="16" y="68" width="10" height="20" rx="3" fill="#EAB308" />
      <Rect x="34" y="75" width="36" height="4" rx="2" fill="#713F12" opacity="0.6" />
      {/* open book */}
      <Path d="M64 66c-14-9-30-11-44-8l2-34c14-3 29-1 42 8z" fill="#FFFFFF" />
      <Path d="M64 66c14-9 30-11 44-8l-2-34c-14-3-29-1-42 8z" fill="#F0FDFA" />
      <Path d="M64 32v34" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
      <Path d="M28 34c9-1 18 0 27 4M28 42c9-1 18 0 27 4M28 50c9-1 18 0 27 4" stroke="#99F6E4" strokeWidth="2.5" strokeLinecap="round" />
      <Path d="M73 38c9-4 18-5 27-4M73 46c9-4 18-5 27-4M73 54c9-4 18-5 27-4" stroke="#5EEAD4" strokeWidth="2.5" strokeLinecap="round" />
      {/* sparkles */}
      <Path d="M118 18l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#FFFFFF" />
      <Circle cx="138" cy="44" r="3" fill="#FFFFFF" opacity="0.8" />
      <Circle cx="12" cy="18" r="2.5" fill="#FFFFFF" opacity="0.7" />
    </Svg>
  );
}

/** Rounded gradient panel used behind hero cards (works on iOS, Android and web). */
export function GradientBg({ from = '#0F766E', to = '#14B8A6', radius = 24 }: { from?: string; to?: string; radius?: number }) {
  return (
    <Svg width="100%" height="100%" preserveAspectRatio="none" style={{ position: 'absolute' }}>
      <Defs>
        <LinearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" rx={radius} fill="url(#g)" />
      <G opacity="0.12">
        <Circle cx="92%" cy="10%" r="70" fill="#FFFFFF" />
        <Circle cx="8%" cy="100%" r="50" fill="#FFFFFF" />
      </G>
    </Svg>
  );
}

/** Login/register art: open book with floating pages. */
export function ReadingArt({ size = 180 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.7} viewBox="0 0 200 140" accessibilityLabel="Open book">
      <Defs>
        <LinearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#CCFBF1" />
          <Stop offset="1" stopColor="#F0FDFA" />
        </LinearGradient>
      </Defs>
      <Ellipse cx="100" cy="74" rx="96" ry="62" fill="url(#bg)" />
      <Ellipse cx="100" cy="124" rx="58" ry="6" fill="#0F766E" opacity="0.12" />
      <Path d="M100 116c-20-12-44-14-64-9l3-58c20-5 42-2 61 10z" fill="#FFFFFF" stroke="#99F6E4" strokeWidth="2" />
      <Path d="M100 116c20-12 44-14 64-9l-3-58c-20-5-42-2-61 10z" fill="#FFFFFF" stroke="#99F6E4" strokeWidth="2" />
      <Path d="M100 59v57" stroke="#0F766E" strokeWidth="3" strokeLinecap="round" />
      <Path d="M48 64c14-2 28 0 40 6M48 76c14-2 28 0 40 6M48 88c14-2 28 0 40 6" stroke="#5EEAD4" strokeWidth="3" strokeLinecap="round" />
      <Path d="M112 70c12-6 26-8 40-6M112 82c12-6 26-8 40-6M112 94c12-6 26-8 40-6" stroke="#2DD4BF" strokeWidth="3" strokeLinecap="round" />
      <Rect x="128" y="14" width="26" height="32" rx="4" fill="#FACC15" transform="rotate(14 141 30)" />
      <Rect x="44" y="18" width="24" height="30" rx="4" fill="#F97316" transform="rotate(-12 56 33)" />
      <Path d="M100 20l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#14B8A6" />
    </Svg>
  );
}
