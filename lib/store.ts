"use client";

import { useSyncExternalStore } from "react";
import type { JobCard, RateItem, ThekedarProfile, Trade } from "./types";
import { SEED_RATE_CARD } from "./seed";
import cleanFixture from "@/fixtures/clean.json";
import missingPriceFixture from "@/fixtures/missing-price.json";
import lowConfidenceFixture from "@/fixtures/low-confidence.json";

const STORAGE_KEY_THEKEDARS = "mm_thekedars";
const STORAGE_KEY_ACTIVE_THEKEDAR = "mm_active_thekedar_id";
const LEGACY_STORAGE_KEY_JOBS = "mistrimunshi_jobs";
const LEGACY_STORAGE_KEY_RATES = "mistrimunshi_rate_cards";

export const DEFAULT_THEKEDAR_ID = "thekedar-tariq";

export const DEFAULT_THEKEDAR_PROFILE: ThekedarProfile = {
  id: DEFAULT_THEKEDAR_ID,
  name: "Ustad Tariq",
  phone: "0300-8214590",
  location: "Gulshan-e-Iqbal, Karachi",
  primaryTrade: "other",
};

const SEED_JOBS: JobCard[] = [
  cleanFixture as JobCard,
  missingPriceFixture as JobCard,
  lowConfidenceFixture as JobCard,
];

function jobsKey(thekedarId: string): string {
  return `mm_jobs_${thekedarId}`;
}

function ratesKey(thekedarId: string): string {
  return `mm_rates_${thekedarId}`;
}

function cloneSeedRateCard(): Record<Trade, RateItem[]> {
  return {
    electrician: SEED_RATE_CARD.electrician.map((item) => ({ ...item })),
    plumber: SEED_RATE_CARD.plumber.map((item) => ({ ...item })),
    ac: SEED_RATE_CARD.ac.map((item) => ({ ...item })),
    other: SEED_RATE_CARD.other.map((item) => ({ ...item })),
  };
}

interface StoreData {
  isLoaded: boolean;
  thekedars: ThekedarProfile[];
  activeThekedarId: string | null;
  jobs: JobCard[];
  rateCards: Record<Trade, RateItem[]>;
}

const SERVER_STORE_DATA: StoreData = {
  isLoaded: false,
  thekedars: [DEFAULT_THEKEDAR_PROFILE],
  activeThekedarId: null,
  jobs: [],
  rateCards: SEED_RATE_CARD,
};

let cachedClientData: StoreData | null = null;
let listeners: Array<() => void> = [];

function notifyListeners() {
  cachedClientData = null;
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.push(listener);
  const handleStorage = (e: StorageEvent) => {
    if (
      !e.key ||
      e.key === STORAGE_KEY_THEKEDARS ||
      e.key === STORAGE_KEY_ACTIVE_THEKEDAR ||
      e.key.startsWith("mm_jobs_") ||
      e.key.startsWith("mm_rates_")
    ) {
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

function ensureDemoSeedData(): void {
  if (typeof window === "undefined") return;

  const demoJobsKey = jobsKey(DEFAULT_THEKEDAR_ID);
  if (!localStorage.getItem(demoJobsKey)) {
    const legacyJobsRaw = localStorage.getItem(LEGACY_STORAGE_KEY_JOBS);
    if (legacyJobsRaw) {
      localStorage.setItem(demoJobsKey, legacyJobsRaw);
    } else {
      localStorage.setItem(demoJobsKey, JSON.stringify(SEED_JOBS));
    }
  }

  const demoRatesKey = ratesKey(DEFAULT_THEKEDAR_ID);
  if (!localStorage.getItem(demoRatesKey)) {
    const legacyRatesRaw = localStorage.getItem(LEGACY_STORAGE_KEY_RATES);
    if (legacyRatesRaw) {
      localStorage.setItem(demoRatesKey, legacyRatesRaw);
    } else {
      localStorage.setItem(demoRatesKey, JSON.stringify(cloneSeedRateCard()));
    }
  }
}

export function getStoredThekedars(): ThekedarProfile[] {
  if (typeof window === "undefined") {
    return [DEFAULT_THEKEDAR_PROFILE];
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY_THEKEDARS);
    if (!raw) {
      const initial = [DEFAULT_THEKEDAR_PROFILE];
      localStorage.setItem(STORAGE_KEY_THEKEDARS, JSON.stringify(initial));
      ensureDemoSeedData();
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const initial = [DEFAULT_THEKEDAR_PROFILE];
      localStorage.setItem(STORAGE_KEY_THEKEDARS, JSON.stringify(initial));
      ensureDemoSeedData();
      return initial;
    }
    ensureDemoSeedData();
    return parsed as ThekedarProfile[];
  } catch (e) {
    console.error("Failed to read thekedars from localStorage", e);
    return [DEFAULT_THEKEDAR_PROFILE];
  }
}

export function getActiveThekedarId(thekedars?: ThekedarProfile[]): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const id =
      localStorage.getItem(STORAGE_KEY_ACTIVE_THEKEDAR) ||
      sessionStorage.getItem(STORAGE_KEY_ACTIVE_THEKEDAR);
    if (!id) return null;
    const list = thekedars || getStoredThekedars();
    return list.some((t) => t.id === id) ? id : null;
  } catch {
    return null;
  }
}

export function getStoredJobs(thekedarId?: string | null): JobCard[] {
  if (typeof window === "undefined") {
    return [];
  }
  const targetId = thekedarId === undefined ? getActiveThekedarId() : thekedarId;
  if (!targetId) {
    return [];
  }

  const key = jobsKey(targetId);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      if (targetId === DEFAULT_THEKEDAR_ID) {
        ensureDemoSeedData();
        const seededRaw = localStorage.getItem(key);
        return seededRaw ? (JSON.parse(seededRaw) as JobCard[]) : SEED_JOBS;
      }
      localStorage.setItem(key, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as JobCard[]) : [];
  } catch (e) {
    console.error("Failed to read jobs from localStorage", e);
    return targetId === DEFAULT_THEKEDAR_ID ? SEED_JOBS : [];
  }
}

export function getStoredRateCards(
  thekedarId?: string | null
): Record<Trade, RateItem[]> {
  if (typeof window === "undefined") {
    return SEED_RATE_CARD;
  }
  const targetId = thekedarId === undefined ? getActiveThekedarId() : thekedarId;
  if (!targetId) {
    return SEED_RATE_CARD;
  }

  const key = ratesKey(targetId);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      if (targetId === DEFAULT_THEKEDAR_ID) {
        ensureDemoSeedData();
        const seededRaw = localStorage.getItem(key);
        return seededRaw
          ? (JSON.parse(seededRaw) as Record<Trade, RateItem[]>)
          : cloneSeedRateCard();
      }
      const freshRates = cloneSeedRateCard();
      localStorage.setItem(key, JSON.stringify(freshRates));
      return freshRates;
    }
    return JSON.parse(raw) as Record<Trade, RateItem[]>;
  } catch (e) {
    console.error("Failed to read rate cards from localStorage", e);
    return cloneSeedRateCard();
  }
}

function getSnapshot(): StoreData {
  if (cachedClientData) {
    return cachedClientData;
  }
  const thekedars = getStoredThekedars();
  const activeThekedarId = getActiveThekedarId(thekedars);
  cachedClientData = {
    isLoaded: true,
    thekedars,
    activeThekedarId,
    jobs: getStoredJobs(activeThekedarId),
    rateCards: getStoredRateCards(activeThekedarId),
  };
  return cachedClientData;
}

function getServerSnapshot(): StoreData {
  return SERVER_STORE_DATA;
}

export function loginThekedar(
  id: string,
  pin?: string,
  remember = true
): { success: boolean; error?: string } {
  const thekedars = getStoredThekedars();
  const target = thekedars.find((t) => t.id === id);
  if (!target) {
    return { success: false, error: "Profile not found" };
  }
  if (target.pin && target.pin !== (pin ?? "").trim()) {
    return { success: false, error: "Invalid 4-digit PIN" };
  }
  if (typeof window !== "undefined") {
    if (remember) {
      localStorage.setItem(STORAGE_KEY_ACTIVE_THEKEDAR, target.id);
      sessionStorage.removeItem(STORAGE_KEY_ACTIVE_THEKEDAR);
    } else {
      sessionStorage.setItem(STORAGE_KEY_ACTIVE_THEKEDAR, target.id);
      localStorage.removeItem(STORAGE_KEY_ACTIVE_THEKEDAR);
    }
    notifyListeners();
  }
  return { success: true };
}

export function registerThekedar(
  profile: Omit<ThekedarProfile, "id"> & { id?: string },
  remember = true
): ThekedarProfile {
  const thekedars = getStoredThekedars();
  const id = profile.id || `thekedar-${Date.now()}`;
  const cleanPin = profile.pin?.trim() ? profile.pin.trim() : undefined;
  const newProfile: ThekedarProfile = {
    id,
    name: profile.name.trim(),
    phone: (profile.phone ?? "").trim(),
    location: (profile.location ?? "").trim() || "Karachi",
    primaryTrade: profile.primaryTrade || "other",
    ...(cleanPin ? { pin: cleanPin } : {}),
  };

  const updated = [newProfile, ...thekedars.filter((t) => t.id !== id)];
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY_THEKEDARS, JSON.stringify(updated));
    localStorage.setItem(jobsKey(id), JSON.stringify([]));
    localStorage.setItem(ratesKey(id), JSON.stringify(cloneSeedRateCard()));
    if (remember) {
      localStorage.setItem(STORAGE_KEY_ACTIVE_THEKEDAR, id);
      sessionStorage.removeItem(STORAGE_KEY_ACTIVE_THEKEDAR);
    } else {
      sessionStorage.setItem(STORAGE_KEY_ACTIVE_THEKEDAR, id);
      localStorage.removeItem(STORAGE_KEY_ACTIVE_THEKEDAR);
    }
    notifyListeners();
  }
  return newProfile;
}

export function updateThekedarProfile(
  updates: Partial<Omit<ThekedarProfile, "id">>
): ThekedarProfile | null {
  const activeId = getActiveThekedarId();
  if (!activeId) return null;

  const thekedars = getStoredThekedars();
  const idx = thekedars.findIndex((t) => t.id === activeId);
  if (idx === -1) return null;

  const current = thekedars[idx];
  const nextPin =
    updates.pin !== undefined
      ? updates.pin.trim() || undefined
      : current.pin;

  const updatedProfile: ThekedarProfile = {
    ...current,
    ...updates,
    name: updates.name !== undefined ? updates.name.trim() : current.name,
    phone: updates.phone !== undefined ? updates.phone.trim() : current.phone,
    location:
      updates.location !== undefined ? updates.location.trim() : current.location,
  };
  if (nextPin) {
    updatedProfile.pin = nextPin;
  } else {
    delete updatedProfile.pin;
  }

  const nextList = [...thekedars];
  nextList[idx] = updatedProfile;

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY_THEKEDARS, JSON.stringify(nextList));
    notifyListeners();
  }
  return updatedProfile;
}

export function logoutThekedar(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(STORAGE_KEY_ACTIVE_THEKEDAR);
    sessionStorage.removeItem(STORAGE_KEY_ACTIVE_THEKEDAR);
    notifyListeners();
  }
}

export function saveJob(job: JobCard): JobCard {
  const activeId = getActiveThekedarId();
  const current = getStoredJobs(activeId);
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

  if (typeof window !== "undefined" && activeId) {
    localStorage.setItem(jobsKey(activeId), JSON.stringify(updated));
    notifyListeners();
  }
  return jobToSave;
}

export function updateJob(id: string, updates: Partial<JobCard>): JobCard | null {
  const activeId = getActiveThekedarId();
  if (!activeId) return null;
  const current = getStoredJobs(activeId);
  const index = current.findIndex((j) => j.id === id);
  if (index === -1) return null;

  const updatedJob: JobCard = {
    ...current[index],
    ...updates,
  };
  const updated = [...current];
  updated[index] = updatedJob;

  if (typeof window !== "undefined") {
    localStorage.setItem(jobsKey(activeId), JSON.stringify(updated));
    notifyListeners();
  }
  return updatedJob;
}

export function togglePaid(id: string): JobCard | null {
  const activeId = getActiveThekedarId();
  if (!activeId) return null;
  const current = getStoredJobs(activeId);
  const index = current.findIndex((j) => j.id === id);
  if (index === -1) return null;

  const updatedJob: JobCard = {
    ...current[index],
    paid: !current[index].paid,
  };
  const updated = [...current];
  updated[index] = updatedJob;

  if (typeof window !== "undefined") {
    localStorage.setItem(jobsKey(activeId), JSON.stringify(updated));
    notifyListeners();
  }
  return updatedJob;
}

export function deleteJob(id: string): void {
  const activeId = getActiveThekedarId();
  if (!activeId) return;
  const current = getStoredJobs(activeId);
  const updated = current.filter((j) => j.id !== id);
  if (typeof window !== "undefined") {
    localStorage.setItem(jobsKey(activeId), JSON.stringify(updated));
    notifyListeners();
  }
}

export function updateRateItem(trade: Trade, item: RateItem): void {
  const activeId = getActiveThekedarId();
  if (!activeId) return;
  const cards = getStoredRateCards(activeId);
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
    localStorage.setItem(ratesKey(activeId), JSON.stringify(updated));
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
  const activeId = getActiveThekedarId();
  if (!activeId) return;
  const cards = getStoredRateCards(activeId);
  const tradeItems = cards[trade] || [];
  const updatedTradeItems = tradeItems.filter((r) => r.id !== itemId);
  const updated = {
    ...cards,
    [trade]: updatedTradeItems,
  };
  if (typeof window !== "undefined") {
    localStorage.setItem(ratesKey(activeId), JSON.stringify(updated));
    notifyListeners();
  }
}

export function resetToSeed(): void {
  const activeId = getActiveThekedarId();
  if (typeof window !== "undefined" && activeId) {
    localStorage.setItem(ratesKey(activeId), JSON.stringify(cloneSeedRateCard()));
    if (activeId === DEFAULT_THEKEDAR_ID) {
      localStorage.setItem(jobsKey(activeId), JSON.stringify(SEED_JOBS));
    }
    notifyListeners();
  }
}

export function useStore() {
  const data = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const activeThekedar =
    data.activeThekedarId
      ? data.thekedars.find((t) => t.id === data.activeThekedarId) ?? null
      : null;

  return {
    isLoaded: data.isLoaded,
    thekedars: data.thekedars,
    activeThekedar,
    jobs: data.jobs,
    rateCards: data.rateCards,
    loginThekedar,
    registerThekedar,
    updateThekedarProfile,
    logoutThekedar,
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
