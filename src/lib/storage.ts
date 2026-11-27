import path from "node:path";
import { dataDir } from "./paths";
import { env } from "../env";
import { mkdir, writeFile, rm, readFile } from "node:fs/promises";
import { S3Client, PutObjectCommand, DeleteObjectsCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";

/**
 * Хранилище фото.
 * Прод: Cloudflare R2 (S3-совместимый API), отдаётся с публичного домена бакета.
 * Локально без R2_*: папка .data/uploads, отдаётся самим бэкендом по /media/*.
 */
export interface Storage {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  removePrefix(prefix: string): Promise<void>;
}

export const r2Configured = () =>
  !!(process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY && process.env.R2_BUCKET);

export function mediaBaseUrl(): string {
  if (r2Configured()) {
    const base = process.env.R2_PUBLIC_URL;
    if (!base) throw new Error("R2_PUBLIC_URL не задан: укажите публичный домен бакета R2");
    return base.replace(/\/$/, "");
  }
  return `${env.publicUrl}/media`;
}

class R2Storage implements Storage {
  private client = new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  });
  private bucket = process.env.R2_BUCKET!;

  async put(key: string, body: Buffer, contentType: string) {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        // Ключи уникальны (uuid), поэтому файлы можно кэшировать навсегда.
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
  }

  async removePrefix(prefix: string) {
    const listed = await this.client.send(new ListObjectsV2Command({ Bucket: this.bucket, Prefix: prefix }));
    const keys = (listed.Contents ?? []).map((o) => ({ Key: o.Key! }));
    if (keys.length) {
      await this.client.send(new DeleteObjectsCommand({ Bucket: this.bucket, Delete: { Objects: keys } }));
    }
  }
}

export const localUploadsDir = () => dataDir("uploads");

class LocalStorage implements Storage {
  async put(key: string, body: Buffer) {
    const file = path.join(localUploadsDir(), key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, body);
  }
  async removePrefix(prefix: string) {
    await rm(path.join(localUploadsDir(), prefix), { recursive: true, force: true });
  }
}

export async function readLocal(key: string): Promise<Buffer | null> {
  const root = localUploadsDir();
  const file = path.resolve(root, key);
  if (!file.startsWith(root)) return null; // защита от ../
  try {
    return await readFile(file);
  } catch {
    return null;
  }
}

let instance: Storage | null = null;
export function storage(): Storage {
  instance ??= r2Configured() ? new R2Storage() : new LocalStorage();
  return instance;
}
