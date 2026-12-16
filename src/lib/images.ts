import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { tr } from '@/i18n';
import type { Photo } from '@/services/books';

/** Width / quality steps tried until the encoded image fits under maxChars. */
interface Preset {
  steps: { width: number; quality: number }[];
  maxChars: number;
}

const PRESETS = {
  bookFull: { steps: [{ width: 800, quality: 0.6 }, { width: 720, quality: 0.45 }, { width: 600, quality: 0.35 }], maxChars: 280_000 },
  bookThumb: { steps: [{ width: 240, quality: 0.5 }, { width: 200, quality: 0.4 }], maxChars: 38_000 },
  banner: { steps: [{ width: 1080, quality: 0.6 }, { width: 900, quality: 0.45 }, { width: 720, quality: 0.35 }], maxChars: 380_000 },
  avatar: { steps: [{ width: 256, quality: 0.6 }, { width: 200, quality: 0.45 }], maxChars: 60_000 },
} satisfies Record<string, Preset>;

type PresetName = keyof typeof PRESETS;

/** Resizes + JPEG-encodes to a base64 data URI small enough to store in Firestore. */
export async function encodeImage(uri: string, sourceWidth: number, preset: PresetName): Promise<string> {
  const { steps, maxChars } = PRESETS[preset];
  let last = '';
  for (const step of steps) {
    const context = ImageManipulator.manipulate(uri);
    if (sourceWidth > step.width) context.resize({ width: step.width });
    const rendered = await context.renderAsync();
    const result = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: step.quality, base64: true });
    last = `data:image/jpeg;base64,${result.base64 ?? ''}`;
    if (last.length <= maxChars) return last;
  }
  if (last.length > maxChars) throw new Error(tr('photo.tooLarge'));
  return last;
}

/** Opens the photo picker. Returns [] if the user cancels. */
export async function pickImages(max: number): Promise<ImagePicker.ImagePickerAsset[]> {
  if (max <= 0) return [];
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: max > 1,
    selectionLimit: max,
    quality: 1,
  });
  return result.canceled ? [] : result.assets.slice(0, max);
}

/** Picks up to `max` book photos and returns full + thumbnail encodings. */
export async function pickBookPhotos(max: number): Promise<Photo[]> {
  const assets = await pickImages(max);
  return Promise.all(
    assets.map(async (a) => ({
      data: await encodeImage(a.uri, a.width, 'bookFull'),
      thumb: await encodeImage(a.uri, a.width, 'bookThumb'),
    })),
  );
}

/** Picks a single image with the given preset. Returns null if cancelled. */
export async function pickSingleImage(preset: 'banner' | 'avatar'): Promise<string | null> {
  const [asset] = await pickImages(1);
  return asset ? encodeImage(asset.uri, asset.width, preset) : null;
}
