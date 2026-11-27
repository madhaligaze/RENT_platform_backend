import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { storage } from "./storage";

const WIDTHS = [480, 960, 1600, 2400];

export type ProcessedImage = {
  key: string;
  width: number;
  height: number;
  variants: number[];
  blur: string;
  tone: string;
};

/**
 * Принимает исходник любого формата (jpg/png/webp/heic с телефона),
 * поворачивает по EXIF, режет на ширины и кладёт webp-варианты в хранилище.
 */
export async function processAndStore(input: Buffer, folder = "media"): Promise<ProcessedImage> {
  const base = sharp(input, { failOn: "none" }).rotate();
  const meta = await base.metadata();
  const srcW = meta.autoOrient?.width ?? meta.width ?? 0;
  const srcH = meta.autoOrient?.height ?? meta.height ?? 0;
  if (!srcW || !srcH) throw new Error("Не удалось прочитать изображение");

  const key = `${folder}/${randomUUID()}`;
  const widths = WIDTHS.filter((w) => w < srcW);
  widths.push(Math.min(srcW, 2400));
  const variants = [...new Set(widths)].sort((a, b) => a - b);

  await Promise.all(
    variants.map(async (w) => {
      const buf = await base.clone().resize({ width: w, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
      await storage().put(`${key}/${w}.webp`, buf, "image/webp");
    }),
  );

  const tiny = await base.clone().resize(24).webp({ quality: 40 }).toBuffer();
  const { dominant } = await base.clone().resize(64).stats();
  const hex = (n: number) => n.toString(16).padStart(2, "0");

  return {
    key,
    width: srcW,
    height: srcH,
    variants,
    blur: `data:image/webp;base64,${tiny.toString("base64")}`,
    tone: `#${hex(dominant.r)}${hex(dominant.g)}${hex(dominant.b)}`,
  };
}
