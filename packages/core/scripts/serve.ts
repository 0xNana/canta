// npm run serve: the API for local development and the Railway service. Local settings come from
// the repo-root .env, plus CANTA_DEV_COUNTRY: the country every local request is treated as coming
// from. Unset, place-gated routes refuse every request unless CANTA_DEV_ALLOW_UNKNOWN_COUNTRY=1.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { EnvError } from "../src/env.js";
import { clientFromHeaders, corsHeaders, corsPreflightHeaders, json, MAX_BODY_BYTES, route, type CantaRequest, type CantaResponse, type ServerDeps } from "../src/http.js";
import { geoDatabase, lookupPlace } from "../src/geo.js";
import { BootError, createServerDeps } from "../src/server-deps.js";

const HOST = process.env.HOST?.trim() || "127.0.0.1";
const DEFAULT_PORT = "3001";
const PLATFORM = process.env.RAILWAY_PROJECT_ID ? "railway" : "local";
// Node applies this timeout to receiving the request body.
const REQUEST_TIMEOUT_MS = 30_000;
const HEADERS_TIMEOUT_MS = 20_000;
// Give active requests a short window to finish during shutdown.
const SHUTDOWN_GRACE_MS = 5_000;

function parsePort(text: string | undefined, variable: string): number {
  const value = text === undefined || text.trim() === "" ? DEFAULT_PORT : text.trim();
  const port = /^[1-9][0-9]{0,4}$/.test(value) ? Number(value) : 0;
  if (port < 1 || port > 65_535) throw new EnvError([variable]);
  return port;
}

// Reads at most one byte past the cap and then stops reading, so an oversized body costs no more
// than that, and route still sees enough to answer 413.
function readBody(req: IncomingMessage): Promise<{ body: string | null; cut: boolean }> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let done = false;
    const finish = (cut: boolean) => {
      if (done) return;
      done = true;
      req.off("data", onData);
      resolve({ body: size === 0 ? null : Buffer.concat(chunks, size).toString("utf8"), cut });
    };
    const onData = (chunk: Buffer) => {
      const room = MAX_BODY_BYTES + 1 - size;
      chunks.push(chunk.subarray(0, room));
      size += Math.min(chunk.length, room);
      if (size > MAX_BODY_BYTES) {
        req.pause();
        finish(true);
      }
    };
    const fail = () => {
      if (done) return;
      done = true;
      reject(new Error("the request ended before its body"));
    };
    req.on("data", onData);
    req.once("end", () => finish(false));
    req.once("error", fail);
    req.once("close", fail);
  });
}

// A null-prototype record, so a header named __proto__ is only ever a header.
function plainHeaders(raw: IncomingMessage["headers"]): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = Object.create(null) as Record<string, string | undefined>;
  for (const [name, value] of Object.entries(raw)) out[name] = Array.isArray(value) ? value.join(", ") : value;
  return out;
}

// The standard URL parser gives the path alone, without the query string; route matches it exactly.
function pathOf(target: string | undefined): string {
  try {
    return new URL(target ?? "", `http://${HOST}`).pathname;
  } catch {
    return "";
  }
}

function send(res: ServerResponse, answer: CantaResponse, close: boolean): void {
  if (res.headersSent || res.destroyed) return;
  for (const [name, value] of Object.entries(answer.headers)) res.setHeader(name, value);
  // Unread body bytes would otherwise be taken as the start of the next request on this socket.
  if (close) res.setHeader("Connection", "close");
  res.statusCode = answer.status;
  res.end(answer.body);
}

async function handle(deps: ServerDeps, devCountry: string | null, req: IncomingMessage, res: ServerResponse): Promise<void> {
  const headers = plainHeaders(req.headers);
  const requestOrigin = headers.origin;
  if (requestOrigin !== undefined && requestOrigin !== deps.origin) {
    send(res, json(403, { ok: false, error: "forbidden_origin" }), true);
    return;
  }
  if (req.method === "OPTIONS") {
    const preflightPath = pathOf(req.url);
    if (!/^\/api\/(?:stocks|quote|claim|judge|gift\/[0-9]{1,78})$/.test(preflightPath)) {
      send(res, json(404, { ok: false, error: "not_found" }), true);
      return;
    }
    const allowedMethod = preflightPath === "/api/stocks" || preflightPath.startsWith("/api/gift/") ? "GET" : "POST";
    if (headers["access-control-request-method"]?.toUpperCase() !== allowedMethod) {
      send(res, json(403, { ok: false, error: "forbidden_origin" }), true);
      return;
    }
    const preflight = corsPreflightHeaders(
      requestOrigin,
      headers["access-control-request-method"],
      headers["access-control-request-headers"],
      deps.origin,
    );
    if (preflight === null) {
      send(res, json(403, { ok: false, error: "forbidden_origin" }), true);
      return;
    }
    send(res, { status: 204, headers: preflight, body: "" }, false);
    return;
  }

  let cut = true;
  try {
    const read = await readBody(req);
    cut = read.cut;
    const path = pathOf(req.url);
    const place = clientFromHeaders(headers, PLATFORM, { socketIp: req.socket.remoteAddress ?? null, devCountry });
    if (PLATFORM === "railway" && (path === "/api/claim" || path === "/api/judge")) {
      const database = await geoDatabase();
      const resolved = await lookupPlace(place.clientIp, async (ip) => database.lookup(ip));
      place.country = resolved.country;
      place.region = resolved.region;
    }
    const request: CantaRequest = { method: req.method ?? "", path, headers, body: read.body, ...place };
    const answer = await route(deps, request);
    answer.headers = { ...answer.headers, ...corsHeaders(requestOrigin, deps.origin) };
    send(res, answer, cut);
  } catch {
    const failure = json(500, { ok: false, error: "internal" });
    failure.headers = { ...failure.headers, ...corsHeaders(requestOrigin, deps.origin) };
    send(res, failure, true);
  }
}

function bootMessage(err: unknown): string {
  if (err instanceof EnvError || err instanceof BootError) return err.message;
  // Anything else is unexpected, and its text could quote a setting, so only its kind is printed.
  return err instanceof Error ? `${err.name} while building the server.` : "an unknown error while building the server.";
}

async function main(): Promise<void> {
  let deps: ServerDeps;
  let port: number;
  try {
    deps = await createServerDeps();
    const portText = process.env.CANTA_API_PORT ?? (PLATFORM === "railway" ? process.env.PORT : undefined);
    port = parsePort(portText, process.env.CANTA_API_PORT === undefined ? "PORT" : "CANTA_API_PORT");
  } catch (err) {
    console.error(`Canta API did not start: ${bootMessage(err)}`);
    process.exitCode = 1;
    return;
  }
  const devCountry = process.env.CANTA_DEV_COUNTRY?.trim() || null;

  const server = createServer({ requestTimeout: REQUEST_TIMEOUT_MS, headersTimeout: HEADERS_TIMEOUT_MS }, (req, res) => {
    void handle(deps, devCountry, req, res);
  });
  server.on("error", (err: NodeJS.ErrnoException) => {
    console.error(`Canta API stopped: ${err.code === "EADDRINUSE" ? `port ${port} is already in use.` : "the server failed."}`);
    process.exitCode = 1;
  });
  server.listen(port, HOST, () => {
    console.log(`Canta API listening on ${HOST === "0.0.0.0" ? "all interfaces" : HOST}:${port}`);
    console.log(`Store: ${deps.storeKind === "upstash" ? "Upstash (shared)" : deps.storeKind === "sqlite" ? "SQLite (persistent, one Machine)" : "memory, this process only (CANTA_ALLOW_MEMORY_STORE=1)"}`);
    console.log(`Vault: ${deps.vault}`);
    if (PLATFORM === "local") console.log(`Local requests count as country: ${devCountry ?? "none (CANTA_DEV_COUNTRY is unset)"}${deps.devAllowUnknownCountry ? ", unknown allowed" : ""}`);
    console.log(`Judge gifts: ${deps.judge === null ? "closed (CANTA_JUDGE_POOL is unset)" : `open, ${deps.judge.pool.size} in the pool`}`);
  });

  process.once("SIGINT", () => {
    console.log(`Shutting down: no new requests, up to ${SHUTDOWN_GRACE_MS / 1000} s for open ones. Press Ctrl+C again to stop at once.`);
    process.once("SIGINT", () => process.exit(1));
    server.close(() => {
      console.log("Canta API stopped.");
      process.exit(0);
    });
    server.closeIdleConnections();
    setTimeout(() => server.closeAllConnections(), SHUTDOWN_GRACE_MS).unref();
  });
}

await main();
