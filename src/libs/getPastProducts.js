import { getMerchFP } from "./getMerchFP.js";

/**
 * Returns past (unavailable) merch products, determined by `is_available !== TRUE`.
 */
export async function getPastProducts(allProducts) {
    const products = allProducts ?? (await getMerchFP());
    return products.filter((product) => product.soldOut);
}
