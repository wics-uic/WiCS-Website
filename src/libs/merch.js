import { parse } from "csv-parse/sync";
import { SHEET_CSV_URL, resolveMerchImage } from "./getMerchFP.js";
import { PER_MERCH_CSV_URL } from "./productImages.js";

function parsePrice(rawPrice) {
  const trimmed = String(rawPrice ?? "").trim();
  if (!trimmed) return null;

  const numeric = Number(trimmed.replace(/^\$/, "").replace(/,/g, ""));
  return Number.isFinite(numeric) ? numeric : null;
}

// Fetch and parse CSV data
async function fetchSheet(url) {
  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`Failed to fetch merch sheet: ${res.status}`);
  }

  const csvText = await res.text();

  return parse(csvText, {
    columns: (header) => header.map((col) => col.trim().toLowerCase()),
    skip_empty_lines: true,
    trim: true,
    bom: true,
    relax_column_count: true,
  });
}

// GET all merch
export async function getMerch() {
  const [merch, variations] = await Promise.all([
    fetchSheet(SHEET_CSV_URL),
    fetchSheet(PER_MERCH_CSV_URL),
  ]);

  return merch
    .filter((r) => String(r.merch_name ?? "").trim() && String(r.id ?? "").trim())
    .map((r) => {
      const id = String(r.id).trim();
      const matchedVariations = variations
        .filter((v) => String(v.id ?? "").trim() === id)
        .map((v) => ({
          picture: resolveMerchImage(v.picture) || null,
          size: String(v["size option"] ?? v.size_options ?? "").trim() || null,
        }));

      const primaryPicture =
        resolveMerchImage(r.merch_picture) ||
        matchedVariations.find((v) => v.picture)?.picture ||
        null;

      return {
        id,
        is_wearable: String(r.is_wearable ?? "").toLowerCase() === "true",
        merch_name: String(r.merch_name).trim(),
        merch_price: parsePrice(r.merch_price),
        merch_picture: primaryPicture,
        merch_description: String(r.merch_description ?? "").trim(),
        is_available: String(r.is_available ?? "").toLowerCase() === "true",
        is_limited_edition: String(r.is_limited_edition ?? "").toLowerCase() === "true",
        date_removed: String(r.date_removed ?? "").trim() || null,
        variations: matchedVariations,
      };
    });
}