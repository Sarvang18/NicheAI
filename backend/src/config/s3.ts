import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";

const isConfigured = Boolean(
  process.env.AWS_ACCESS_KEY_ID &&
  process.env.AWS_SECRET_ACCESS_KEY &&
  process.env.S3_BUCKET_NAME
);

let s3Client: S3Client | null = null;
const bucketName = process.env.S3_BUCKET_NAME || "";
const publicUrl = process.env.S3_PUBLIC_URL || "";

if (isConfigured) {
  s3Client = new S3Client({
    region: process.env.AWS_REGION || "ap-south-1",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  });
  console.log("S3 client initialized for bucket:", bucketName);
} else {
  console.warn("S3 not configured — avatar/image uploads will be skipped.");
}

export function isS3Configured(): boolean {
  return isConfigured && s3Client !== null;
}

/**
 * Uploads a buffer to S3 with the specified key and content type.
 * Returns the public URL of the uploaded object.
 */
export async function uploadToS3(
  key: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  if (!s3Client) {
    throw new Error("S3 client not configured");
  }

  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );

  return `${publicUrl}/${key}`;
}

/**
 * Deletes an object from S3 by key.
 */
export async function deleteFromS3(key: string): Promise<void> {
  if (!s3Client) return;
  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    })
  );
}

/**
 * Extracts the S3 object key from a full public URL.
 */
export function getS3KeyFromUrl(url: string): string | null {
  if (!publicUrl || !url.startsWith(publicUrl)) return null;
  return url.replace(`${publicUrl}/`, "");
}

export default {
  isS3Configured,
  uploadToS3,
  deleteFromS3,
  getS3KeyFromUrl,
};
