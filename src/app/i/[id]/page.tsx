import { Suspense } from "react";

import { InterviewApp } from "@/components/interview-app";

export default function InterviewPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading the interview…</p>}>
      <InterviewApp />
    </Suspense>
  );
}
