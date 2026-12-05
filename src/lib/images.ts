export function resolveImageUrl(
  imagePath: string | null | undefined,
  endpoint: string | undefined = process.env.S3_ENDPOINT,
  bucket: string | undefined = process.env.S3_BUCKET_NAME || "perfumes",
): string | null {
  if (!imagePath) return null;

  const trimmed = imagePath.trim();
  if (!trimmed) return null;

  // External URLs and browser object/data URLs
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }

  const cleanEndpoint = endpoint?.replace(/\/+$/, "") || "";
  const cleanBucket = bucket?.replace(/^\/+|\/+$/g, "") || "perfumes";
  let cleanKey = trimmed.replace(/^\/+/, "");

  // Backwards-compatibility if a legacy record was saved as "<bucket>/<key>"
  if (cleanKey.startsWith(`${cleanBucket}/`)) {
    cleanKey = cleanKey.slice(cleanBucket.length + 1);
  }

  if (!cleanKey) return null;
  if (!cleanEndpoint) return `/${cleanBucket}/${cleanKey}`;

  return `${cleanEndpoint}/${cleanBucket}/${cleanKey}`;
}

export function extractS3Key(
  imagePath: string | null | undefined,
  bucket: string | undefined = process.env.S3_BUCKET_NAME || "perfumes",
): string | null {
  if (!imagePath) return null;

  const trimmed = imagePath.trim();
  if (!trimmed) return null;

  // Never attempt to delete external CDN images or browser URLs from S3
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:")
  ) {
    return null;
  }

  const cleanBucket = bucket?.replace(/^\/+|\/+$/g, "") || "perfumes";
  let cleanKey = trimmed.replace(/^\/+/, "");

  if (cleanKey.startsWith(`${cleanBucket}/`)) {
    cleanKey = cleanKey.slice(cleanBucket.length + 1);
  }

  return cleanKey || null;
}
