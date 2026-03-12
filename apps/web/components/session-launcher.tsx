"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { CreateSessionInput, SessionRecord } from "@vibe-interview/shared";

const initialForm: CreateSessionInput = {
  interviewerName: "Jordan Interviewer",
  candidateName: "Casey Candidate",
  title: "Full-stack debugging loop",
  language: "typescript",
};

export function SessionLauncher() {
  const router = useRouter();
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const response = await fetch("/api/sessions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(form),
    });

    if (!response.ok) {
      setError("Unable to create session.");
      return;
    }

    const session = (await response.json()) as SessionRecord;

    startTransition(() => {
      router.push(`/sessions/${session.id}`);
    });
  }

  function setField<Key extends keyof CreateSessionInput>(
    key: Key,
    value: CreateSessionInput[Key],
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  return (
    <form className="launcher" onSubmit={handleSubmit}>
      <div className="field-grid">
        <label>
          <span>Interviewer</span>
          <input
            value={form.interviewerName}
            onChange={(event) => setField("interviewerName", event.target.value)}
          />
        </label>
        <label>
          <span>Candidate</span>
          <input
            value={form.candidateName}
            onChange={(event) => setField("candidateName", event.target.value)}
          />
        </label>
        <label>
          <span>Prompt Title</span>
          <input
            value={form.title}
            onChange={(event) => setField("title", event.target.value)}
          />
        </label>
        <label>
          <span>Language</span>
          <select
            value={form.language}
            onChange={(event) => setField("language", event.target.value)}
          >
            <option value="typescript">TypeScript</option>
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
          </select>
        </label>
      </div>

      <div className="launcher-actions">
        <button type="submit" disabled={isPending}>
          {isPending ? "Creating..." : "Create interview session"}
        </button>
        {error ? <p className="error-text">{error}</p> : null}
      </div>
    </form>
  );
}

