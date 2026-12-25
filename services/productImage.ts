// Keep embedded product photos small enough for the catalog and browser cache.
const maxImageLength = 120_000;

export function normalizeImageUrl(input: string) {
  const value = input.trim();
  const markdown = value.match(/^\[.*?\]\((https?:\/\/.+)\)$/i);
  return markdown?.[1] ?? value.replace(/^public\//, '/');
}

export async function prepareProductImage(file: File): Promise<string> {
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');

    for (const size of [960, 768, 576, 384, 256]) {
      const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      let result = canvas.toDataURL('image/webp', 0.84);
      if (result.startsWith('data:image/png') && result.length > maxImageLength) {
        result = canvas.toDataURL('image/jpeg', 0.84);
      }
      if (result.startsWith('data:image/') && result.length <= maxImageLength) return result;
    }
    throw new Error('Image too large');
  } finally {
    URL.revokeObjectURL(source);
  }
}
