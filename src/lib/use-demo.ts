"use client";

import { use } from "react";
import { browser } from "react-dom";
import { useSyncExternalStore } from "react";

import { getEmptyStore, getStore, subscribe } from "@/lib/storage";

export function useDemoStore() {
  use(
    browser(
      "Demonstration campaigns and interviews are stored in this browser.",
    ),
  );
  return useSyncExternalStore(subscribe, getStore, getEmptyStore);
}
