#!/usr/bin/env node
import * as readline from "node:readline";
import { AiChili } from "../client.js";
import { AiChiliMcpServer, type JsonRpcRequest } from "./server.js";

const ratingEnv = (process.env.AICHILI_RATING ?? "sfw").toLowerCase();
const client = new AiChili({
  apiKey: process.env.AICHILI_API_KEY,
  accessToken: process.env.AICHILI_ACCESS_TOKEN,
  rating: ratingEnv === "nsfw" ? "nsfw" : "sfw",
  gameSlug: process.env.AICHILI_GAME_SLUG,
  clientId: process.env.AICHILI_CLIENT_ID,
  clientSecret: process.env.AICHILI_CLIENT_SECRET,
  routerBaseUrl: process.env.AICHILI_ROUTER_BASE_URL,
  characterApiBaseUrl: process.env.AICHILI_CHARACTER_API_URL,
  studioBaseUrl: process.env.AICHILI_STUDIO_BASE_URL,
  cinemaBaseUrl: process.env.AICHILI_CINEMA_BASE_URL,
});

const server = new AiChiliMcpServer(client);
const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const req = JSON.parse(trimmed) as JsonRpcRequest;
    const res = await server.handleMessage(req);
    if (res) {
      process.stdout.write(`${JSON.stringify(res)}\n`);
    }
  } catch (err) {
    process.stdout.write(
      `${JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: err instanceof Error ? err.message : "Parse error" },
      })}\n`,
    );
  }
});
