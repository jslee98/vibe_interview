"use client";

import Editor, { type OnMount } from "@monaco-editor/react";
import { MonacoBinding } from "y-monaco";
import { WebsocketProvider } from "y-websocket";
import * as Y from "yjs";
import { useEffect, useRef, useState } from "react";
import type { SessionParticipant, SessionRecord } from "@vibe-interview/shared";

const starterByLanguage: Record<string, string> = {
  javascript: `export function solve(input) {\n  return input;\n}\n`,
  python: `def solve(input_data):\n    return input_data\n`,
  typescript: `export function solve(input: string) {\n  return input;\n}\n`,
};

function realtimeUrl(sessionId: string) {
  const base = process.env.NEXT_PUBLIC_REALTIME_URL ?? "ws://localhost:4001";
  return `${base.replace(/\/$/, "")}/collaboration/${sessionId}`;
}

function awarenessToParticipants(
  states: Iterable<unknown>,
  fallback: SessionParticipant[],
): SessionParticipant[] {
  const presence = Array.from(states)
    .map((state) => {
      if (!state || typeof state !== "object" || !("user" in state)) {
        return null;
      }

      const user = (state as { user?: { name?: string; role?: SessionParticipant["role"] } }).user;

      if (!user?.name) {
        return null;
      }

      return {
        id: `${user.role ?? "candidate"}-${user.name}`,
        name: user.name,
        role: user.role ?? "candidate",
      } satisfies SessionParticipant;
    })
    .filter((participant): participant is SessionParticipant => participant !== null);

  return presence.length > 0 ? presence : fallback;
}

export function CollaborativeEditor({ session }: { session: SessionRecord }) {
  const providerRef = useRef<WebsocketProvider | null>(null);
  const docRef = useRef<Y.Doc | null>(null);
  const bindingRef = useRef<MonacoBinding | null>(null);
  const [presence, setPresence] = useState(session.participants);
  const [connection, setConnection] = useState<"connecting" | "connected" | "disconnected">(
    "connecting",
  );

  const onMount: OnMount = (editor) => {
    const model = editor.getModel();

    if (!model) {
      return;
    }

    const doc = new Y.Doc();
    const provider = new WebsocketProvider(realtimeUrl(session.id), session.id, doc, {
      connect: true,
    });
    const awareness = provider.awareness;
    const text = doc.getText("monaco");

    docRef.current = doc;
    providerRef.current = provider;

    awareness.setLocalStateField("user", session.participants[0]);

    if (text.length === 0) {
      text.insert(0, starterByLanguage[session.language] ?? starterByLanguage.typescript);
    }

    bindingRef.current = new MonacoBinding(text, model, new Set([editor]), awareness);

    provider.on("status", (event: { status: "connecting" | "connected" | "disconnected" }) => {
      setConnection(event.status);
    });

    const syncPresence = () => {
      setPresence(
        awarenessToParticipants(awareness.getStates().values(), session.participants),
      );
    };

    awareness.on("change", syncPresence);
    syncPresence();

    editor.updateOptions({
      automaticLayout: true,
      fontSize: 15,
      minimap: { enabled: false },
      padding: { top: 18 },
      smoothScrolling: true,
    });
  };

  useEffect(() => {
    return () => {
      bindingRef.current?.destroy();
      providerRef.current?.destroy();
      docRef.current?.destroy();
    };
  }, []);

  return (
    <main className="room-layout">
      <section className="editor-panel">
        <div className="panel-bar">
          <div>
            <p className="panel-label">Session</p>
            <h2>{session.title}</h2>
          </div>
          <span className={`connection-pill connection-${connection}`}>
            {connection}
          </span>
        </div>
        <Editor
          defaultLanguage={session.language}
          height="72vh"
          onMount={onMount}
          options={{ automaticLayout: true }}
          theme="vs-light"
        />
      </section>

      <aside className="sidebar">
        <section className="sidebar-card">
          <p className="panel-label">Participants</p>
          <ul className="presence-list">
            {presence.map((participant) => (
              <li key={participant.id}>
                <strong>{participant.name}</strong>
                <span>{participant.role}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="sidebar-card">
          <p className="panel-label">Realtime Status</p>
          <p className="meta-line">Room ID: {session.id}</p>
          <p className="meta-line">Language: {session.language}</p>
          <p className="meta-line">Endpoint: {realtimeUrl(session.id)}</p>
        </section>

        <section className="sidebar-card">
          <p className="panel-label">Agent Feed</p>
          <p className="placeholder-text">
            Reserved for future policy-gated agent actions.
          </p>
        </section>
      </aside>
    </main>
  );
}
