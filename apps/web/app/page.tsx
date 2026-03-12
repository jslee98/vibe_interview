import { defaultSessionStatus } from "@vibe-interview/shared";
import { SessionLauncher } from "@/components/session-launcher";

export default function HomePage() {
  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">Phase 0</p>
        <h1>Vibe Interview</h1>
        <p className="lede">
          The monorepo scaffold is in place. Shared editing, sandbox execution,
          and policy-gated agent controls come next.
        </p>
      </section>

      <section className="card-grid">
        <article className="card">
          <h2>Web App</h2>
          <p>Next.js + React shell for interviewer and candidate flows.</p>
        </article>
        <article className="card">
          <h2>Realtime</h2>
          <p>Dedicated WebSocket service for Yjs sync and presence.</p>
        </article>
        <article className="card">
          <h2>Sandbox</h2>
          <p>Server-owned Docker execution boundary for future run/test actions.</p>
        </article>
      </section>

      <section className="status">
        <h2>Default Session State</h2>
        <pre>{JSON.stringify(defaultSessionStatus, null, 2)}</pre>
      </section>

      <section className="status">
        <h2>Launch a local session</h2>
        <SessionLauncher />
      </section>
    </main>
  );
}
