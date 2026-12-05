import { ImageResponse } from "next/og";
import { loadFonts, ShareCard } from "./og/og";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Canta · Stock gifts on Base";

export default async function Image() {
  return new ImageResponse(<ShareCard meta="BUILT ON BASE SEPOLIA" lineOne="Give a piece of" lineTwo="the upside." />, {
    ...size,
    fonts: await loadFonts(),
  });
}
