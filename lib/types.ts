export type Trade = "electrician" | "plumber" | "ac" | "other";

export interface RateItem {
    id: string;
    name: string;
    unit: "job" | "point" | "piece" | "visit";
    price: number | null;
}

export interface Item {
    desc: string;
    qty: number;
    unit_price: number | null;
    kind: "labor" | "part";
    rate_card_id: string | null;
}

export interface ThekedarProfile {
    id: string;
    name: string;
    phone: string;
    location: string;
    primaryTrade: Trade;
    pin?: string;
}

export interface JobCard {
    id?: string;
    created?: string;
    customer_name?: string;
    customer_phone?: string;
    area?: string;
    trade: Trade;
    items: Item[];
    advance_paid: number;
    notes?: string;
    paid?: boolean;
    confidence: "high" | "low";
    unclear: string[];
}