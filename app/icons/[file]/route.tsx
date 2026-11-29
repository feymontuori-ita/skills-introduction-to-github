import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

// PWA icons, drawn at build time: burgundy tile, ivory serif "T", marigold dot.
const SIZES: Record<string, { size: number; maskable?: boolean }> = {
  "icon-192.png": { size: 192 },
  "icon-512.png": { size: 512 },
  "maskable-512.png": { size: 512, maskable: true },
  "apple-touch-icon.png": { size: 180 },
};

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(SIZES).map((file) => ({ file }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const spec = SIZES[file];
  if (!spec) return new Response("Not found", { status: 404 });
  const { size, maskable } = spec;

  const font = await readFile(
    path.join(process.cwd(), "node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff"),
  );
  const fontSize = Math.round(size * (maskable ? 0.5 : 0.66));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#741D38",
          color: "#F6F3EF",
          fontFamily: "Instrument Serif",
          fontSize,
          lineHeight: 1,
          paddingTop: Math.round(size * 0.04),
        }}
      >
        T<span style={{ color: "#F2B705" }}>.</span>
      </div>
    ),
    { width: size, height: size, fonts: [{ name: "Instrument Serif", data: font, weight: 400, style: "normal" }] },
  );
}
