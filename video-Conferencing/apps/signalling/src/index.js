import express from "express";
import http from "http";
import { Server } from "socket.io";
import dotenv from "dotenv";
import cors from "cors";
import debug from "debug";
import { setupCallEvents } from "./events/call-event.js";

dotenv.config();
const log = debug("signalling:server");

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || "*";

const app = express();
app.use(cors({ origin: CORS_ORIGIN }));

app.get("/", (req, res) => res.send("AI-RTC Signalling Server"));

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: CORS_ORIGIN },
  maxHttpBufferSize: 1e6 // 1MB, adjust if you send large payloads
});

// Simple server-level middleware for auth (optional)
io.use((socket, next) => {
  // token can be sent on connection: io.connect(url, { auth: { token } })
  const token = socket.handshake.auth?.token;
  socket.auth = { user: null };

  if (token && process.env.JWT_SECRET) {
    // validate token (non-blocking if not configured)
    try {
      const jwt =  import("jsonwebtoken");
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.auth.user = decoded;
      return next();
    } catch (err) {
      log("JWT verify failed:", err.message);
      return next(new Error("Authentication error"));
    }
  }
  // allow anonymous if no JWT_SECRET configured or no token provided
  return next();
});

// Setup event handlers (keeps index.js clean)
setupCallEvents(io);

server.listen(PORT, () => {
  log(`Signalling server listening on http://localhost:${PORT}`);
  console.log(`Signalling server listening on http://localhost:${PORT}`);
});
