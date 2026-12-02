import { S3Client } from "@aws-sdk/client-s3";

if (
  !process.env.S3_ENDPOINT ||
  !process.env.S3_ACCESS_KEY ||
  !process.env.S3_SECRET_KEY
) {
  throw new Error("Missing S3 storage credentials in environment variables.");
}

export const s3Client = new S3Client({
  endpoint: process.env.S3_ENDPOINT,
  region: "us-east-1", // AWS SDK enforces a placeholder string parameter format
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY,
    secretAccessKey: process.env.S3_SECRET_KEY,
  },
  forcePathStyle: true, // Crucial architectural flag for self-hosted S3-compatible storage
});
