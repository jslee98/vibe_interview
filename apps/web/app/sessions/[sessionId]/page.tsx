import { notFound } from "next/navigation";
import { CollaborativeEditor } from "@/components/collaborative-editor";
import { getSession } from "@/lib/session-store";

export default async function SessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const session = getSession(sessionId);

  if (!session) {
    notFound();
  }

  return <CollaborativeEditor session={session} />;
}

