import express from "express";
import http from "http";
import { Server }
from "socket.io";

import socketHandler
from "./socketHandler.js";

const app =
  express();

const server =
  http.createServer(app);

const io =
  new Server(server, {

    cors: {
      origin:
        "http://localhost:5173"
    }
  });

socketHandler(io);

server.listen(
  5000,
  () => {
    console.log(
      "Server running on 5000"
    );
  }
);