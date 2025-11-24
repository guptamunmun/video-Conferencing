import debug from "debug";
import jwt from "jsonwebtoken";

const log = debug("signalling:events");

/**
 * In-memory room => Set(socketId) store.
 * - Good for dev and single-node setups.
 * - Replace with Redis pub/sub for multi-node scale.
 */
const rooms = new Map();

function addPeerToRoom(roomId, socketId) {
  const s = rooms.get(roomId) || new Set();
  s.add(socketId);
  rooms.set(roomId, s);
}

function removePeerFromRoom(roomId, socketId) {
  const s = rooms.get(roomId);
  if (!s) return;
  s.delete(socketId);
  if (s.size === 0) rooms.delete(roomId);
  else rooms.set(roomId, s);
}

export function setupCallEvents(io) {
  io.on("connection", (socket) => {
    log("client connected", socket.id);

    // join-room expects { roomId, token? }
    socket.on("join-room", (payload = {}) => {
      const { roomId, token } = payload;
      if (!roomId) return socket.emit("error", { message: "roomId required" });
        console.log("client on join-room:", roomId);
      // optional role/user extraction from token
      if (token && process.env.JWT_SECRET) {
        try {
          const decoded = jwt.verify(token, process.env.JWT_SECRET);
          socket.user = decoded;
        } catch (err) {
          log("Invalid token on join-room:", err.message);
          socket.emit("join-error", { message: "invalid token" });
          return;
        }
      }

      socket.join(roomId);
      addPeerToRoom(roomId, socket.id);

      // notify peers in room that a new peer joined
      socket.to(roomId).emit("peer-joined", {
        id: socket.id,
        user: socket.user || null,
      });

      // send the list of existing peers to the new peer
      const peers = Array.from(rooms.get(roomId) || []).filter((id) => id !== socket.id);
      socket.emit("peers", { peers });
      log(`socket ${socket.id} joined ${roomId}`);
    });

    // handle signaling messages (offer/answer/ice)
    // payload: { to, data }
    socket.on("signal", (payload = {}) => {
        
      const { to, data } = payload;
       console.log("📡 Signal received:",data);
      if (!to || !data) return;
      // forward to target socket
      io.to(to).emit("signal", { from: socket.id, data });
    });

    // client requests the current peers in a room
    socket.on("get-peers", ({ roomId } = {}) => {
      if (!roomId) return socket.emit("error", { message: "roomId required" });
      const peers = Array.from(rooms.get(roomId) || []).filter((id) => id !== socket.id);
      socket.emit("peers", { peers });
    });

    // client leaves a room
    socket.on("leave-room", ({ roomId } = {}) => {
      if (!roomId) return;
      socket.leave(roomId);
      removePeerFromRoom(roomId, socket.id);
      socket.to(roomId).emit("peer-left", { id: socket.id });
      log(`socket ${socket.id} left ${roomId}`);
    });

    // cleanup on disconnect
    socket.on("disconnect", (reason) => {
      log(`socket disconnected ${socket.id} reason=${reason}`);
      // remove from all rooms
      for (const [roomId, set] of rooms.entries()) {
        if (set.has(socket.id)) {
          removePeerFromRoom(roomId, socket.id);
          socket.to(roomId).emit("peer-left", { id: socket.id });
        }
      }
    });
  });
}
