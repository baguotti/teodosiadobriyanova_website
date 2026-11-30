export interface CompressedImage {
  filename: string;
  publicPath: string;
  base64: string;
  previewUrl: string;
}

const TARGET_MAX_BASE64_CHARS = 700_000; // ~525 KB binary

function sanitizeBaseName(name: string): string {
  const withoutExt = name.replace(/\.[^/.]+$/, '');
  const slug = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || 'image';
}

export async function compressImageFile(
  file: File,
  maxWidth = 1200,
  initialQuality = 0.82,
): Promise<CompressedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, or WebP).');
  }

  const bitmapUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('Could not open this image. Try saving it as a JPG or PNG first.'));
      el.src = bitmapUrl;
    });

    const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is not supported in this browser.');

    // Fill with white first so transparent PNGs convert cleanly to JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let quality = initialQuality;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    let base64 = dataUrl.split(',')[1] || '';

    while (base64.length > TARGET_MAX_BASE64_CHARS && quality > 0.55) {
      quality = Math.max(0.55, quality - 0.1);
      dataUrl = canvas.toDataURL('image/jpeg', quality);
      base64 = dataUrl.split(',')[1] || '';
    }

    const stamp = Date.now().toString(36).slice(-5);
    const rand = Math.random().toString(36).slice(2, 5);
    const filename = `${sanitizeBaseName(file.name)}-${stamp}${rand}.jpg`;

    return {
      filename,
      publicPath: `/assets/${filename}`,
      base64,
      previewUrl: dataUrl,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
