import { NextResponse } from "next/server";
import type { CreateSessionInput } from "@vibe-interview/shared";
import { createSession } from "@/lib/session-store";

function isCreateSessionInput(payload: unknown): payload is CreateSessionInput {
  if (!payload || typeof payload !== "object") {
    return false;
  }

  const candidate = payload as Record<string, unknown>;

  return [
    candidate.interviewerName,
    candidate.candidateName,
    candidate.title,
    candidate.language,
  ].every((field) => typeof field === "string" && field.trim().length > 0);
}

export async function POST(request: Request) {
  const payload: unknown = await request.json();

  if (!isCreateSessionInput(payload)) {
    return NextResponse.json(
      { error: "Invalid session payload." },
      { status: 400 },
    );
  }

  const session = createSession(payload);
  return NextResponse.json(session, { status: 201 });
}

