import { Suspense } from "react";

import { InterviewApp } from "@/components/interview-app";
import { PUBLIC_DEMO_ID } from "@/lib/scenarios";

export function generateStaticParams() {
  return [{ id: PUBLIC_DEMO_ID }];
}

export const dynamicParams = process.env.STATIC_EXPORT === "1" ? false : true;

export default function InterviewPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading the interview…</p>}>
      <InterviewApp />
    </Suspense>
  );
}
