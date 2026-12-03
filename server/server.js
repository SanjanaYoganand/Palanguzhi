
import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";

import socketHandler from "./socketHandler.js";

const app = express();

const server = http.createServer(app);

const allowedOrigins = [
  "http://localhost:5173",
  process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
  origin: allowedOrigins
}));

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"]
  }
});

socketHandler(io);

app.get("/", (req, res) => {
  res.send("Pallanguzhi server is running!");
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
