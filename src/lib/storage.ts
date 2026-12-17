import { demonstrationCampaign, PUBLIC_DEMO_ID } from "@/lib/scenarios";
import type { Campaign, DemoStore, InterviewSession } from "@/lib/types";

export const STORAGE_KEY = "cvp-demo-v1";

const EMPTY: DemoStore = { campaigns: [], sessions: [] };
const PUBLIC_DEMO = demonstrationCampaign();
const SEEDED: DemoStore = { campaigns: [PUBLIC_DEMO], sessions: [] };

function withPublicDemo(store: DemoStore): DemoStore {
  if (store.campaigns.some((item) => item.id === PUBLIC_DEMO_ID)) return store;
  return { ...store, campaigns: [PUBLIC_DEMO, ...store.campaigns] };
}

function normalizeCampaign(campaign: Campaign): Campaign {
  const strategy = campaign.strategy
    ? {
        ...campaign.strategy,
        simulated: campaign.strategy.simulated !== false,
        model: campaign.strategy.model ?? null,
      }
    : null;
  return {
    ...campaign,
    additionalContext: campaign.additionalContext ?? "",
    generationMode: campaign.generationMode === "live" ? "live" : "demo",
    clarificationRound: campaign.clarificationRound ?? 0,
    pendingQuestions: Array.isArray(campaign.pendingQuestions) ? campaign.pendingQuestions : [],
    strategy,
  };
}

let memory: DemoStore = EMPTY;
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      memory = SEEDED;
      return;
    }
    const parsed = JSON.parse(raw) as DemoStore;
    if (Array.isArray(parsed.campaigns) && Array.isArray(parsed.sessions)) {
      memory = withPublicDemo({
        sessions: parsed.sessions,
        campaigns: parsed.campaigns.map(normalizeCampaign),
      });
    } else {
      memory = SEEDED;
    }
  } catch {
    memory = SEEDED;
  }
}

export function getEmptyStore(): DemoStore {
  return SEEDED;
}

export function getStore(): DemoStore {
  hydrate();
  return memory;
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function persist(next: DemoStore) {
  memory = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  emit();
}

export function saveCampaign(campaign: Campaign) {
  const store = getStore();
  const index = store.campaigns.findIndex((item) => item.id === campaign.id);
  const campaigns = [...store.campaigns];
  if (index === -1) campaigns.unshift(campaign);
  else campaigns[index] = campaign;
  persist({ ...store, campaigns });
}

export function saveSession(session: InterviewSession) {
  const store = getStore();
  const index = store.sessions.findIndex((item) => item.id === session.id);
  const sessions = [...store.sessions];
  if (index === -1) sessions.unshift(session);
  else sessions[index] = session;
  persist({ ...store, sessions });
}

export function replaceFictionalSessions(
  campaignId: string,
  nextSessions: InterviewSession[],
) {
  const store = getStore();
  const sessions = store.sessions.filter(
    (session) => !(session.campaignId === campaignId && session.fictional),
  );
  persist({ ...store, sessions: [...nextSessions, ...sessions] });
}

export function clearDemo() {
  persist(SEEDED);
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(STORAGE_KEY);
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    hydrated = false;
    memory = EMPTY;
    hydrate();
    emit();
  });
}
