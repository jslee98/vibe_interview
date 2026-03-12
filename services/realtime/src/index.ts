import { createServer, type IncomingMessage } from "node:http";
import { parse } from "node:url";
import { createHealthSnapshot } from "@vibe-interview/shared";
import * as decoding from "lib0/decoding";
import * as encoding from "lib0/encoding";
import * as awarenessProtocol from "y-protocols/awareness";
import * as syncProtocol from "y-protocols/sync";
import * as Y from "yjs";
import { WebSocketServer, type RawData, type WebSocket } from "ws";

const port = Number(process.env.PORT ?? 4001);
const messageSync = 0;
const messageAwareness = 1;

interface RoomState {
  doc: Y.Doc;
  awareness: awarenessProtocol.Awareness;
  sockets: Set<WebSocket>;
  destroy: () => void;
}

const rooms = new Map<string, RoomState>();

function send(ws: WebSocket, payload: Uint8Array) {
  if (ws.readyState === ws.OPEN) {
    ws.send(payload);
  }
}

function broadcast(room: RoomState, payload: Uint8Array) {
  for (const socket of room.sockets) {
    send(socket, payload);
  }
}

function getRoom(roomId: string) {
  const existing = rooms.get(roomId);

  if (existing) {
    return existing;
  }

  const doc = new Y.Doc();
  const awareness = new awarenessProtocol.Awareness(doc);
  const sockets = new Set<WebSocket>();

  const updateHandler = (update: Uint8Array) => {
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, messageSync);
    syncProtocol.writeUpdate(encoder, update);
    broadcast(room, encoding.toUint8Array(encoder));
  };

  const awarenessHandler = ({
    added,
    updated,
    removed,
  }: {
    added: number[];
    updated: number[];
    removed: number[];
  }) => {
    const changedClients = added.concat(updated, removed);

    if (changedClients.length === 0) {
      return;
    }

    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, messageAwareness);
    encoding.writeVarUint8Array(
      encoder,
      awarenessProtocol.encodeAwarenessUpdate(awareness, changedClients),
    );
    broadcast(room, encoding.toUint8Array(encoder));
  };

  doc.on("update", updateHandler);
  awareness.on("update", awarenessHandler);

  const room: RoomState = {
    doc,
    awareness,
    sockets,
    destroy: () => {
      doc.off("update", updateHandler);
      awareness.off("update", awarenessHandler);
      awareness.destroy();
      doc.destroy();
      rooms.delete(roomId);
    },
  };

  rooms.set(roomId, room);

  return room;
}

function sendInitialSync(ws: WebSocket, room: RoomState) {
  const syncEncoder = encoding.createEncoder();
  encoding.writeVarUint(syncEncoder, messageSync);
  syncProtocol.writeSyncStep1(syncEncoder, room.doc);
  send(ws, encoding.toUint8Array(syncEncoder));

  const awarenessStates = Array.from(room.awareness.getStates().keys());

  if (awarenessStates.length === 0) {
    return;
  }

  const awarenessEncoder = encoding.createEncoder();
  encoding.writeVarUint(awarenessEncoder, messageAwareness);
  encoding.writeVarUint8Array(
    awarenessEncoder,
    awarenessProtocol.encodeAwarenessUpdate(room.awareness, awarenessStates),
  );
  send(ws, encoding.toUint8Array(awarenessEncoder));
}

function handleMessage(room: RoomState, ws: WebSocket, payload: RawData) {
  const data =
    payload instanceof Uint8Array ? payload : new Uint8Array(payload as ArrayBuffer);
  const decoder = decoding.createDecoder(data);
  const messageType = decoding.readVarUint(decoder);

  switch (messageType) {
    case messageSync: {
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, messageSync);
      syncProtocol.readSyncMessage(decoder, encoder, room.doc, ws);

      if (encoding.length(encoder) > 1) {
        send(ws, encoding.toUint8Array(encoder));
      }
      break;
    }
    case messageAwareness: {
      const update = decoding.readVarUint8Array(decoder);
      awarenessProtocol.applyAwarenessUpdate(room.awareness, update, ws);
      break;
    }
    default:
      break;
  }
}

function roomIdFromUrl(url: string | undefined) {
  if (!url) {
    return null;
  }

  const pathname = parse(url).pathname ?? "";
  const match = pathname.match(/^\/collaboration\/([^/]+)$/);

  return match?.[1] ?? null;
}

const server = createServer((request, response) => {
  if (request.url === "/health") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(
      JSON.stringify({
        ...createHealthSnapshot("realtime", port),
        rooms: rooms.size,
      }),
    );
    return;
  }

  response.writeHead(404, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ error: "Not found" }));
});

const webSocketServer = new WebSocketServer({ noServer: true });

webSocketServer.on("connection", (ws: WebSocket, _request: IncomingMessage, roomId: string) => {
  const room = getRoom(roomId.toString());
  room.sockets.add(ws);
  sendInitialSync(ws, room);

  ws.on("message", (payload: RawData) => {
    handleMessage(room, ws, payload);
  });

  ws.on("close", () => {
    room.sockets.delete(ws);

    if (room.sockets.size === 0) {
      room.destroy();
    }
  });
});

server.on("upgrade", (request, socket, head) => {
  const roomId = roomIdFromUrl(request.url);

  if (!roomId) {
    socket.destroy();
    return;
  }

  webSocketServer.handleUpgrade(request, socket, head, (ws) => {
    webSocketServer.emit("connection", ws, request, roomId);
  });
});

server.listen(port, () => {
  console.log(`[realtime] listening on :${port}`);
});
