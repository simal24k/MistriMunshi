import type { RateItem, Trade } from "./types";

export const SEED_RATE_CARD: Record<Trade, RateItem[]> = {
    electrician: [
        { id: "elec-1", name: "Socket / Switch Change (sample, edit)", unit: "piece", price: 300 },
        { id: "elec-2", name: "Ceiling Fan Installation (sample, edit)", unit: "piece", price: 800 },
        { id: "elec-3", name: "MCB Breaker Change (sample, edit)", unit: "piece", price: 600 },
        { id: "elec-4", name: "New Wiring Per Point (sample, edit)", unit: "point", price: 1200 },
        { id: "elec-5", name: "UPS / Inverter Connection (sample, edit)", unit: "job", price: 2000 },
        { id: "elec-6", name: "Fault-Finding Visit (sample, edit)", unit: "visit", price: 700 },
    ],
    plumber: [
        { id: "plumb-1", name: "Tap / Mixer Change (sample, edit)", unit: "piece", price: 800 },
        { id: "plumb-2", name: "Geyser Thermostat Replacement (sample, edit)", unit: "job", price: 1500 },
        { id: "plumb-3", name: "Pipe Leak Repair (sample, edit)", unit: "job", price: 1000 },
        { id: "plumb-4", name: "Flush Tank / Muslim Shower Repair (sample, edit)", unit: "job", price: 900 },
        { id: "plumb-5", name: "Water Motor Fitting (sample, edit)", unit: "job", price: 2500 },
        { id: "plumb-6", name: "Inspection / Visit Fee (sample, edit)", unit: "visit", price: 600 },
    ],
    ac: [
        { id: "ac-1", name: "Split AC General Service (sample, edit)", unit: "job", price: 2000 },
        { id: "ac-2", name: "AC Gas Charging R22/R410 (sample, edit)", unit: "job", price: 4500 },
        { id: "ac-3", name: "Split AC Installation (sample, edit)", unit: "job", price: 3500 },
        { id: "ac-4", name: "Indoor/Outdoor PCB Repair (sample, edit)", unit: "job", price: 3000 },
        { id: "ac-5", name: "Capacitor Replacement (sample, edit)", unit: "piece", price: 1200 },
        { id: "ac-6", name: "AC Diagnostic Visit (sample, edit)", unit: "visit", price: 800 },
    ],
    other: [
        { id: "oth-1", name: "General Repair Labor (sample, edit)", unit: "job", price: 1000 },
        { id: "oth-2", name: "Site Inspection Visit (sample, edit)", unit: "visit", price: 500 },
    ],
};