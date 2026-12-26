import "server-only";
import { REGIONS } from "@/lib/regions";
import type { Address } from "@/lib/types";
import { HttpError } from "./auth";
import { text } from "./http";
export function phone(v: unknown) {
  const s = text(v, "Phone number", { max: 24 }).replace(/[\s()-]/g, "");
  if (!/^(\+?\d{9,15})$/.test(s)) throw new HttpError(422, "Enter a valid phone number.");
  return s;
}
function region(v: unknown) {
  const s = text(v, "Region", { max: 80 });
  if (!REGIONS.includes(s)) throw new HttpError(422, "Choose a region from the list.");
  return s;
}
export function parseAddress(v: unknown): Address {
  const a = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { name: text(a.name, "Full name", { max: 100 }), phone: phone(a.phone), line1: text(a.line1, "Address"), city: text(a.city, "Town or city", { max: 80 }), region: region(a.region), country: "Ghana", notes: text(a.notes ?? "", "Delivery notes", { min: 0, max: 400 }) };
}
