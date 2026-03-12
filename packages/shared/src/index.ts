export type ServiceName = "web" | "realtime" | "sandbox";

export type SessionStatus = "created" | "active" | "completed";
export type SessionRole = "interviewer" | "candidate";

export interface SessionSummary {
  id: string;
  interviewId: string;
  status: SessionStatus;
  participantCount: number;
  language: string;
  title: string;
}

export interface SessionParticipant {
  id: string;
  name: string;
  role: SessionRole;
}

export interface SessionRecord extends SessionSummary {
  createdAt: string;
  participants: SessionParticipant[];
}

export interface CreateSessionInput {
  interviewerName: string;
  candidateName: string;
  title: string;
  language: string;
}

export interface PresenceEvent {
  sessionId: string;
  participants: SessionParticipant[];
}

export interface HealthSnapshot {
  service: ServiceName;
  port: number;
  startedAt: string;
}

export const defaultSessionStatus: SessionSummary = {
  id: "session_local",
  interviewId: "interview_local",
  status: "created",
  participantCount: 0,
  language: "typescript",
  title: "Frontend Pairing Exercise",
};

export function createHealthSnapshot(
  service: ServiceName,
  port: number,
): HealthSnapshot {
  return {
    service,
    port,
    startedAt: new Date().toISOString(),
  };
}
