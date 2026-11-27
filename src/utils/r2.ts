import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { config } from "../config";
import { ValidationError } from "./error-handlers";

let client: S3Client | null = null;

const r2 = () => {
  if (!config.R2.ENABLED) {
    throw new ValidationError("Cloudflare R2 тохируулаагүй байна.");
  }
  if (!client) {
    client = new S3Client({
      region: "auto",
      endpoint: `https://${config.R2.ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.R2.ACCESS_KEY_ID,
        secretAccessKey: config.R2.SECRET_ACCESS_KEY,
      },
    });
  }
  return client;
};

export const uploadToR2 = async (input: {
  key: string;
  body: Buffer;
  contentType: string;
}) => {
  await r2().send(
    new PutObjectCommand({
      Bucket: config.R2.BUCKET,
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType,
    }),
  );
  return {
    key: input.key,
    url: `${config.R2.PUBLIC_URL}/${input.key}`,
  };
};

export const deleteFromR2 = async (key: string) => {
  if (!config.R2.ENABLED || !key) return;
  await r2().send(
    new DeleteObjectCommand({
      Bucket: config.R2.BUCKET,
      Key: key,
    }),
  );
};
