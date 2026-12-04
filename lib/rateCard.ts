import type { JobCard, RateItem } from "./types";

export function applyRateCard(j: JobCard, card: RateItem[]): JobCard {
    const byId = new Map(card.map((r) => [r.id, r]));
    const items = j.items.map((i) => {
        const r = i.rate_card_id ? byId.get(i.rate_card_id) : undefined;
        if (i.rate_card_id && !r) return { ...i, rate_card_id: null };
        if (r && i.unit_price == null) return { ...i, unit_price: r.price };
        return i;
    });
    return { ...j, items };
}