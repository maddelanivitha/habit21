import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync } from 'expo-image-picker';

export async function chooseProfilePhoto(): Promise<string | undefined> {
  const result = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
  });
  if (result.canceled) return undefined;
  const asset = result.assets[0];
  const size = Math.min(asset.width, asset.height);
  const context = ImageManipulator.manipulate(asset.uri);
  try {
    context.crop({
      originX: Math.floor((asset.width - size) / 2),
      originY: Math.floor((asset.height - size) / 2),
      width: size,
      height: size,
    });
    context.resize({ width: Math.min(size, 256) });
    const image = await context.renderAsync();
    try {
      const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
      if (!saved.base64) throw new Error('Photo could not be saved.');
      return 'data:image/jpeg;base64,' + saved.base64;
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}
