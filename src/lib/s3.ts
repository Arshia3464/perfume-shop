import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { env } from "@/env";
import { extractS3Key } from "./images";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export const s3Client = new S3Client({
  endpoint: env.S3_INTERNAL_ENDPOINT || env.S3_ENDPOINT,
  region: "us-east-1",
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY,
    secretAccessKey: env.S3_SECRET_KEY,
  },
  forcePathStyle: true,
});

export async function uploadImageToS3(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("فرمت تصویر مجاز نیست (فقط JPG، PNG، WebP یا AVIF).");
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("حجم تصویر نباید بیشتر از ۵ مگابایت باشد.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const rawExt = file.name.split(".").pop()?.toLowerCase() || "png";
  const safeExt = /^[a-z0-9]{1,5}$/.test(rawExt) ? rawExt : "png";
  const key = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${safeExt}`;

  await s3Client.send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: file.type,
    }),
  );

  return key;
}

export async function deleteImageFromS3(
  imagePath: string | null | undefined,
): Promise<void> {
  const key = extractS3Key(imagePath, env.S3_BUCKET_NAME);
  if (!key) return;

  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: env.S3_BUCKET_NAME,
      Key: key,
    }),
  );
}
