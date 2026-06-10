/**
 * Photo capture, library picking, and persistence. The picked/captured image is
 * a temporary file; we copy it into the app's document directory and hand back a
 * stable `file://` URI for the database to hold (invariant #1: the row owns the
 * URI, the filesystem owns the bytes).
 *
 * App-only (native modules) — not exercised by the Node test layer.
 */
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

import { newId } from '@/db/ids';

const PHOTOS_DIR = 'plant-photos';

function photosDirectory(): Directory {
  const dir = new Directory(Paths.document, PHOTOS_DIR);
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

/** Copy a temporary asset into the document directory; return its stable URI. */
function persist(tempUri: string): string {
  const ext = /\.([a-zA-Z0-9]+)(?:\?.*)?$/.exec(tempUri)?.[1] ?? 'jpg';
  const destination = new File(photosDirectory(), `${newId()}.${ext}`);
  new File(tempUri).copySync(destination);
  return destination.uri;
}

/** Launch the camera. Returns a stable photo URI, or null if denied/canceled. */
export async function captureWithCamera(): Promise<string | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) return null;

  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? persist(asset.uri) : null;
}

/** Pick from the photo library. Returns a stable photo URI, or null if canceled. */
export async function pickFromLibrary(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.7,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? persist(asset.uri) : null;
}

/** Best-effort removal of photo files (e.g. after a plant is deleted). */
export function deletePhotoFiles(uris: string[]): void {
  for (const uri of uris) {
    try {
      const file = new File(uri);
      if (file.exists) file.delete();
    } catch {
      // A missing or already-removed file is fine.
    }
  }
}
