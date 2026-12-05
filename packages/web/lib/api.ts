import { canonicalOrigin } from "@canta/core/src/origin.js";

/** The API is local during development and explicitly configured for hosted frontend builds. */
export function cantaApiOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_CANTA_API_ORIGIN?.trim();
  if (configured) return canonicalOrigin(configured);
  if (process.env.NODE_ENV === "development") return "http://localhost:3001";
  throw new Error("NEXT_PUBLIC_CANTA_API_ORIGIN must be set to the Canta API origin.");
}
