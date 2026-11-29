import { parse } from "csv-parse/sync";
import { resolveMerchImage } from "./getMerchFP.js";

export const PER_MERCH_CSV_URL =
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vRXDjy_7F_EIXKaUX42jDb3_SbY5vlvi-cmDYEc_2p2aMfv9DX7VyQYPdpIEubE_oSJM5EcekznflmX/pub?gid=1392276876&single=true&output=csv";

// Get API for product images & sizing options (if applicable)
export async function getProductImages(id) {
    const res = await fetch(PER_MERCH_CSV_URL);

    if (!res.ok) {
        throw new Error(`Failed to fetch product images sheet: ${res.status}`);
    }

    const csvText = await res.text();
    const rows = parse(csvText, {
        columns: (header) => header.map((col) => col.trim().toLowerCase()),
        skip_empty_lines: true,
        trim: true,
        bom: true,
        relax_column_count: true,
    });

    const targetId = String(id).trim();
    const matchingRows = rows.filter(
        (r) => String(r.id ?? "").trim() === targetId
    );

    const imageSet = new Set();
    const sizeSet = new Set();

    for (const row of matchingRows) {
        const rawPicture = String(row.picture ?? row.merch_picture ?? "").trim();
        if (rawPicture) {
            const resolved = resolveMerchImage(rawPicture);
            if (resolved) {
                imageSet.add(resolved);
            }
        }

        const rawSize = String(
            row["size option"] ??
                row.size_options ??
                row.size_option ??
                row.size ??
                ""
        ).trim();
        if (rawSize) {
            for (const part of rawSize.split(",")) {
                const cleaned = part.trim();
                if (cleaned) {
                    sizeSet.add(cleaned.toUpperCase());
                }
            }
        }
    }

    return {
        id: targetId,
        images: Array.from(imageSet),
        sizeOptions: Array.from(sizeSet),
    };
}