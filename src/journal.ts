import { useSyncExternalStore } from "react";
import { TRIP_DAYS } from "./data";
import { dayLabel, store } from "./lib";

/** One thing planned or done on a day. Place fields are copied in so the entry survives data refreshes. */
export interface Entry {
  id: string;
  text: string;
  time?: string; // "HH:MM"
  done: boolean;
  place?: { id: string; name: string; lat: number; lng: number; cat: string };
  note?: string;
}
export interface Day {
  entries: Entry[];
  story?: string;
  answers?: Record<string, string>;
  rating?: number; // 1–5
  mvp?: string;
}
export type Journal = Record<string, Day>;

const KEY = "journal:v1";
export const loadJournal = (): Journal => store.get<Journal>(KEY, {});
export const saveJournal = (j: Journal) => store.set(KEY, j);
export const emptyDay = (): Day => ({ entries: [] });
export const newId = () => Math.random().toString(36).slice(2, 9);

export const PROMPTS = [
  { id: "best", q: "Best moment of the day?" },
  { id: "food", q: "Best thing you ate or drank?" },
  { id: "laugh", q: "What made everyone laugh?" },
  { id: "wipe", q: "Biggest wipeout, fail or near-miss?" },
  { id: "who", q: "Who stole the show today, and why?" },
  { id: "new", q: "Something new you tried or learned?" },
  { id: "found", q: "Best find: a spot, a view, a person?" },
  { id: "quote", q: "Quote of the day?" },
  { id: "again", q: "What would you do again tomorrow?" },
  { id: "skip", q: "What would you skip next time?" },
  { id: "sunset", q: "Where were you at sunset?" },
  { id: "late", q: "How did the night end?" },
];
/** Three prompts per day, rotating so each day asks something a little different. */
export function promptsFor(iso: string) {
  const i = Math.max(0, TRIP_DAYS.indexOf(iso));
  return [0, 1, 2].map((k) => PROMPTS[(i * 3 + k * 4 + (k ? i : 0)) % PROMPTS.length]).filter((p, k, a) => a.findIndex((x) => x.id === p.id) === k);
}

export const dayHasStory = (d?: Day) => !!d && (!!d.story?.trim() || Object.values(d.answers ?? {}).some((v) => v.trim()) || !!d.rating);
export const dayFilled = (d?: Day) => !!d && (d.entries.length > 0 || dayHasStory(d));

/** Plain-text recap of the whole trip, for copying, sharing or saving. */
export function recapText(j: Journal) {
  const out: string[] = ["Sayulita, Dec 15–23, 2026", ""];
  for (const iso of TRIP_DAYS) {
    const d = j[iso]; if (!dayFilled(d)) continue;
    out.push(`## ${dayLabel(iso)}${d!.rating ? "  " + "★".repeat(d!.rating) : ""}`);
    const done = d!.entries.filter((e) => e.done), planned = d!.entries.filter((e) => !e.done);
    for (const e of sortEntries(done)) out.push(`- ${e.time ? e.time + " " : ""}${e.text}${e.note ? ": " + e.note : ""}`);
    if (planned.length) out.push(`(Planned, not checked off: ${planned.map((e) => e.text).join(", ")})`);
    if (d!.story?.trim()) out.push("", d!.story.trim());
    for (const p of PROMPTS) { const a = d!.answers?.[p.id]?.trim(); if (a) out.push(`${p.q} ${a}`); }
    if (d!.mvp?.trim()) out.push(`MVP: ${d!.mvp.trim()}`);
    out.push("");
  }
  return out.join("\n").trim();
}

export const sortEntries = (es: Entry[]) => [...es].sort((a, b) => (a.time ?? "99") .localeCompare(b.time ?? "99"));

// A tiny shared store so any card can add to the journal without threading props through every panel.
let current: Journal = loadJournal();
const subs = new Set<() => void>();
export function setJournal(next: Journal) { current = next; saveJournal(next); subs.forEach((f) => f()); }
export function useJournal(): Journal {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => current);
}
export function updateDay(iso: string, fn: (d: Day) => Day) {
  setJournal({ ...current, [iso]: fn(current[iso] ?? emptyDay()) });
}
export function addEntry(iso: string, e: Omit<Entry, "id" | "done"> & { done?: boolean }) {
  updateDay(iso, (d) => ({ ...d, entries: [...d.entries, { id: newId(), done: false, ...e }] }));
}
