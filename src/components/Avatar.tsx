import { Image } from 'expo-image';

import { AvatarPlaceholder } from './svg';

/** User photo, or an SVG silhouette when none is set. */
export function Avatar({ uri, size = 64 }: { uri?: string; name?: string; size?: number }) {
  return uri ? (
    <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" cachePolicy="memory-disk" />
  ) : (
    <AvatarPlaceholder size={size} />
  );
}
