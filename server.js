const express = require("express");
const http = require("http");
const WebSocket = require("ws");

const app = express();
app.use(express.static(__dirname));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const players = new Map();
let nextId = 1;

wss.on("connection", ws => {
  if (players.size >= 4) {
    ws.close();
    return;
  }

  const id = String(nextId++);
  players.set(id, { x: 0, z: 0 });

  ws.send(JSON.stringify({ type: "welcome", id }));

  function broadcast() {
    const msg = JSON.stringify({
      type: "players",
      players: Object.fromEntries(players)
    });

    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(msg);
      }
    });
  }

  broadcast();

  ws.on("message", message => {
    try {
      const data = JSON.parse(message);

      if (data.type === "move" && players.has(id)) {
        const x = Number(data.x);
        const z = Number(data.z);

        if (!Number.isFinite(x) || !Number.isFinite(z)) return;

        players.set(id, {
          x: Math.max(-20, Math.min(20, x)),
          z: Math.max(-20, Math.min(20, z))
        });

        broadcast();
      }
    } catch (error) {}
  });

  ws.on("close", () => {
    players.delete(id);
    broadcast();
  });
});

server.listen(process.env.PORT || 3000, "0.0.0.0", () => {
  console.log("THE HAVELI server running on port 3000");
});
