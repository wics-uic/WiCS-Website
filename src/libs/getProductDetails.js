import { parse } from "csv-parse/sync";
import { SHEET_CSV_URL, resolveMerchImage } from "./getMerchFP.js";

const DEFAULT_WEARABLE_SIZES = ["S", "M", "L", "XL"];

function parsePrice(rawPrice) {
    const trimmed = String(rawPrice ?? "").trim();
    if (!trimmed) return 0;

    const numeric = Number(trimmed.replace(/^\$/, "").replace(/,/g, ""));
    return Number.isFinite(numeric) ? numeric : 0;
}

export async function getProductDetails(productId) {
    const res = await fetch(SHEET_CSV_URL);

    if (!res.ok) {
        throw new Error(`Failed to fetch sheet: ${res.status}`);
    }

    const csvText = await res.text();

    const rows = parse(csvText, {
        columns: (header) => header.map((col) => col.trim().toLowerCase()),
        skip_empty_lines: true,
        trim: true,
        bom: true,
        relax_column_count: true,
    });

    const targetId = String(productId).trim();
    const product = rows.find((r) => String(r.id ?? "").trim() === targetId);

    if (!product || !String(product.merch_name ?? "").trim()) {
        return null;
    }

    const isWearable =
        String(product.is_wearable ?? "").trim().toLowerCase() === "true";
    const inStock =
        String(product.is_available ?? "").trim().toLowerCase() === "true";
    const limitedEdition =
        String(product.is_limited_edition ?? "").trim().toLowerCase() === "true";

    return {
        id: String(product.id ?? "").trim(),
        name: String(product.merch_name ?? "").trim(),
        price: parsePrice(product.merch_price),
        image: resolveMerchImage(product.merch_picture),
        description: String(product.merch_description ?? "").trim(),
        inStock,
        limitedEdition,
        isWearable,
        sizes: isWearable ? DEFAULT_WEARABLE_SIZES : [],
        availableUntil: String(product.date_removed ?? "").trim(),
    };
}