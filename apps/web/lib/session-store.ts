import type {
  CreateSessionInput,
  SessionParticipant,
  SessionRecord,
} from "@vibe-interview/shared";

const sessionStore = new Map<string, SessionRecord>();

function createParticipant(
  name: string,
  role: SessionParticipant["role"],
): SessionParticipant {
  return {
    id: crypto.randomUUID(),
    name,
    role,
  };
}

export function createSession(input: CreateSessionInput): SessionRecord {
  const participants = [
    createParticipant(input.interviewerName, "interviewer"),
    createParticipant(input.candidateName, "candidate"),
  ];

  const session: SessionRecord = {
    id: crypto.randomUUID(),
    interviewId: crypto.randomUUID(),
    status: "created",
    participantCount: participants.length,
    language: input.language,
    title: input.title,
    createdAt: new Date().toISOString(),
    participants,
  };

  sessionStore.set(session.id, session);

  return session;
}

export function getSession(sessionId: string): SessionRecord | undefined {
  return sessionStore.get(sessionId);
}

