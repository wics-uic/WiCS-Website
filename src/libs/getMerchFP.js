import { parse } from "csv-parse/sync";

export const SHEET_CSV_URL =
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vRXDjy_7F_EIXKaUX42jDb3_SbY5vlvi-cmDYEc_2p2aMfv9DX7VyQYPdpIEubE_oSJM5EcekznflmX/pub?output=csv";

const merchImages = import.meta.glob(
    "/src/assets/merch/**/*.{jpg,jpeg,png,webp,avif,gif,svg,JPG,JPEG,PNG,WEBP,AVIF,GIF,SVG}",
    {
        eager: true,
        query: "?url",
        import: "default",
    }
);

export function resolveMerchImage(imageValue) {
    const trimmed = String(imageValue ?? "").trim();
    if (!trimmed) return "";

    const normalized = trimmed
        .replace(/^\/+/, "")
        .replace(/^(WiCS-Website\/)?(\.\/)?(src\/assets\/merch\/)?/i, "");

    if (!normalized) return "";

    const directKey = `/src/assets/merch/${normalized}`;
    if (typeof merchImages[directKey] === "string") {
        return merchImages[directKey];
    }

    const lowerNormalized = normalized.toLowerCase();
    for (const [path, url] of Object.entries(merchImages)) {
        if (
            path.toLowerCase().endsWith(`/${lowerNormalized}`) &&
            typeof url === "string"
        ) {
            return url;
        }
    }

    // Fallback: match by filename without extension (e.g. "whiteshirt" -> "whiteshirt.png")
    const hasExtension = /\.[^/.]+$/.test(lowerNormalized);
    if (!hasExtension) {
        for (const [path, url] of Object.entries(merchImages)) {
            const filename = path.split("/").pop()?.toLowerCase() ?? "";
            const stem = filename.replace(/\.[^/.]+$/, "");
            if (stem === lowerNormalized && typeof url === "string") {
                return url;
            }
        }
    }

    return "";
}

function formatPrice(rawPrice) {
    const trimmed = String(rawPrice ?? "").trim();
    if (!trimmed) return "";

    const numeric = Number(trimmed.replace(/^\$/, "").replace(/,/g, ""));
    if (Number.isFinite(numeric)) {
        return `$${numeric.toFixed(2)}`;
    }

    return trimmed;
}

export async function getMerchFP() {
    const res = await fetch(SHEET_CSV_URL);
    if (!res.ok) {
        throw new Error(
            `Failed to fetch product name, price, and image: ${res.status}`
        );
    }

    const rows = parse(await res.text(), {
        skip_empty_lines: true,
        trim: true,
        bom: true,
        relax_column_count: true,
    });

    if (rows.length === 0) {
        return [];
    }

    const headers = rows[0].map((header) => header.trim().toLowerCase());
    const nameColumn = headers.indexOf("merch_name");
    const pictureColumn = headers.indexOf("merch_picture");
    const priceColumn = headers.indexOf("merch_price");
    const idColumn = headers.indexOf("id");
    const availableColumn = headers.indexOf("is_available");

    if (nameColumn === -1) {
        throw new Error("The published CSV needs a missing column: merch_name");
    } else if (pictureColumn === -1) {
        throw new Error("The published CSV needs a missing column: merch_picture");
    } else if (priceColumn === -1) {
        throw new Error("The published CSV needs a missing column: merch_price");
    } else if (idColumn === -1) {
        throw new Error("The published CSV needs a missing column: id");
    }

    const products = rows
        .slice(1)
        .map((row) => {
            const rawAvailable =
                availableColumn !== -1
                    ? String(row[availableColumn] ?? "").trim().toLowerCase()
                    : "";
            const isAvailable =
                availableColumn !== -1 ? rawAvailable === "true" : true;

            return {
                id: String(row[idColumn] ?? "").trim(),
                name: String(row[nameColumn] ?? "").trim(),
                image: resolveMerchImage(row[pictureColumn]),
                price: formatPrice(row[priceColumn]),
                isAvailable,
                soldOut: !isAvailable,
            };
        })
        .filter((product) => product.name !== "");

    const seenIDs = new Set();
    for (const product of products) {
        if (!product.id) {
            throw new Error(`Missing ID for product: ${product.name}`);
        }
        if (seenIDs.has(product.id)) {
            throw new Error(`Duplicate product ID spotted: ${product.id}`);
        }

        seenIDs.add(product.id);
    }

    return products;
}

