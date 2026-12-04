import type { JobCard } from "./types";

export function totals(j: JobCard) {
    const subtotal = j.items.reduce((s, i) => s + (i.unit_price ?? 0) * i.qty, 0);
    return {
        subtotal,
        balance: subtotal - (j.advance_paid ?? 0),
        missingPrices: j.items.filter((i) => i.unit_price == null).map((i) => i.desc),
    };
}