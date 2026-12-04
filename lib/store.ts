"use client";

import { useSyncExternalStore } from "react";
import type { JobCard, RateItem, Trade } from "./types";
import { SEED_RATE_CARD } from "./seed";
import cleanFixture from "@/fixtures/clean.json";
import missingPriceFixture from "@/fixtures/missing-price.json";
import lowConfidenceFixture from "@/fixtures/low-confidence.json";

const STORAGE_KEY_JOBS = "mistrimunshi_jobs";
const STORAGE_KEY_RATES = "mistrimunshi_rate_cards";

const SEED_JOBS: JobCard[] = [
  cleanFixture as JobCard,
  missingPriceFixture as JobCard,
  lowConfidenceFixture as JobCard,
];

interface StoreData {
  jobs: JobCard[];
  rateCards: Record<Trade, RateItem[]>;
}

const SERVER_STORE_DATA: StoreData = {
  jobs: SEED_JOBS,
  rateCards: SEED_RATE_CARD,
};

let cachedClientData: StoreData | null = null;
let listeners: Array<() => void> = [];

function notifyListeners() {
  cachedClientData = null; // Invalidate cache
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.push(listener);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY_JOBS || e.key === STORAGE_KEY_RATES) {
      notifyListeners();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners = listeners.filter((l) => l !== listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

export function getStoredJobs(): JobCard[] {
  if (typeof window === "undefined") {
    return SEED_JOBS;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY_JOBS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_JOBS, JSON.stringify(SEED_JOBS));
      return SEED_JOBS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error("Failed to read jobs from localStorage", e);
    return SEED_JOBS;
  }
}

export function getStoredRateCards(): Record<Trade, RateItem[]> {
  if (typeof window === "undefined") {
    return SEED_RATE_CARD;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RATES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(SEED_RATE_CARD));
      return SEED_RATE_CARD;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error("Failed to read rate cards from localStorage", e);
    return SEED_RATE_CARD;
  }
}

function getSnapshot(): StoreData {
  if (cachedClientData) {
    return cachedClientData;
  }
  cachedClientData = {
    jobs: getStoredJobs(),
    rateCards: getStoredRateCards(),
  };
  return cachedClientData;
}

function getServerSnapshot(): StoreData {
  return SERVER_STORE_DATA;
}

export function saveJob(job: JobCard): JobCard {
  const current = getStoredJobs();
  const id = job.id || `job-${Date.now()}`;
  const now = new Date().toISOString();
  const jobToSave: JobCard = {
    ...job,
    id,
    created: job.created || now,
    paid: job.paid ?? false,
    confidence: job.confidence || "high",
    unclear: job.unclear || [],
  };

  const existingIndex = current.findIndex((j) => j.id === id);
  let updated: JobCard[];
  if (existingIndex >= 0) {
    updated = [...current];
    updated[existingIndex] = jobToSave;
  } else {
    updated = [jobToSave, ...current];
  }

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY_JOBS, JSON.stringify(updated));
    notifyListeners();
  }
  return jobToSave;
}

export function updateJob(id: string, updates: Partial<JobCard>): JobCard | null {
  const current = getStoredJobs();
  const index = current.findIndex((j) => j.id === id);
  if (index === -1) return null;

  const updatedJob: JobCard = {
    ...current[index],
    ...updates,
  };
  const updated = [...current];
  updated[index] = updatedJob;

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY_JOBS, JSON.stringify(updated));
    notifyListeners();
  }
  return updatedJob;
}

export function togglePaid(id: string): JobCard | null {
  const current = getStoredJobs();
  const index = current.findIndex((j) => j.id === id);
  if (index === -1) return null;

  const updatedJob: JobCard = {
    ...current[index],
    paid: !current[index].paid,
  };
  const updated = [...current];
  updated[index] = updatedJob;

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY_JOBS, JSON.stringify(updated));
    notifyListeners();
  }
  return updatedJob;
}

export function deleteJob(id: string): void {
  const current = getStoredJobs();
  const updated = current.filter((j) => j.id !== id);
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY_JOBS, JSON.stringify(updated));
    notifyListeners();
  }
}

export function updateRateItem(trade: Trade, item: RateItem): void {
  const cards = getStoredRateCards();
  const tradeItems = cards[trade] || [];
  const index = tradeItems.findIndex((r) => r.id === item.id);
  let updatedTradeItems: RateItem[];
  if (index >= 0) {
    updatedTradeItems = [...tradeItems];
    updatedTradeItems[index] = item;
  } else {
    updatedTradeItems = [...tradeItems, item];
  }
  const updated = {
    ...cards,
    [trade]: updatedTradeItems,
  };
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(updated));
    notifyListeners();
  }
}

export function addRateItem(trade: Trade, item: Omit<RateItem, "id">): RateItem {
  const newItem: RateItem = {
    ...item,
    id: `${trade}-${Date.now()}`,
  };
  updateRateItem(trade, newItem);
  return newItem;
}

export function deleteRateItem(trade: Trade, itemId: string): void {
  const cards = getStoredRateCards();
  const tradeItems = cards[trade] || [];
  const updatedTradeItems = tradeItems.filter((r) => r.id !== itemId);
  const updated = {
    ...cards,
    [trade]: updatedTradeItems,
  };
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(updated));
    notifyListeners();
  }
}

export function resetToSeed(): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY_JOBS, JSON.stringify(SEED_JOBS));
    localStorage.setItem(STORAGE_KEY_RATES, JSON.stringify(SEED_RATE_CARD));
    notifyListeners();
  }
}

export function useStore() {
  const data = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return {
    isLoaded: true,
    jobs: data.jobs,
    rateCards: data.rateCards,
    saveJob,
    updateJob,
    deleteJob,
    togglePaid,
    updateRateItem,
    addRateItem,
    deleteRateItem,
    resetToSeed,
  };
}
