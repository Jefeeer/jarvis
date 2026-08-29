import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

const app = createApp();

describe("GET /api/health", () => {
  it("returns online status and service name", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("online");
    expect(res.body.service).toBe("JARVIS");
    expect(typeof res.body.timestamp).toBe("string");
  });
});

describe("GET /api/system", () => {
  it("returns the contract system shape with integer percentages", async () => {
    const res = await request(app).get("/api/system");
    expect(res.status).toBe(200);
    expect(Number.isInteger(res.body.cpu.usage)).toBe(true);
    expect(Number.isInteger(res.body.memory.percentage)).toBe(true);
    expect(Number.isInteger(res.body.disk.percentage)).toBe(true);
    expect(Number.isInteger(res.body.load.value)).toBe(true);
    expect(["Low", "Moderate", "High"]).toContain(res.body.load.label);
    expect(typeof res.body.memory.used).toBe("number");
    expect(typeof res.body.memory.total).toBe("number");
  });
});

describe("GET /api/status", () => {
  it("returns uptime, sessions=1 and a valid assistantState", async () => {
    const res = await request(app).get("/api/status");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("online");
    expect(res.body.sessions).toBe(1);
    expect(Number.isInteger(res.body.uptime)).toBe(true);
    expect(typeof res.body.commands).toBe("number");
    expect([
      "idle",
      "listening",
      "thinking",
      "speaking",
      "offline",
      "error",
    ]).toContain(res.body.assistantState);
  });
});

describe("GET /api/weather", () => {
  it("returns the contract weather shape", async () => {
    const res = await request(app).get("/api/weather");
    expect(res.status).toBe(200);
    expect(typeof res.body.temperature).toBe("number");
    expect(typeof res.body.location).toBe("string");
    expect(typeof res.body.condition).toBe("string");
    expect([
      "clear",
      "clouds",
      "rain",
      "drizzle",
      "thunderstorm",
      "snow",
      "mist",
    ]).toContain(res.body.icon);
  });
});

describe("POST /api/chat", () => {
  it("replies to a valid message", async () => {
    const res = await request(app)
      .post("/api/chat")
      .send({ message: "hello" });
    expect(res.status).toBe(200);
    expect(typeof res.body.reply).toBe("string");
    expect(res.body.reply.length).toBeGreaterThan(0);
    expect(typeof res.body.timestamp).toBe("string");
    expect(res.body.state).toBe("idle");
  });

  it("increments the commands counter", async () => {
    const before = (await request(app).get("/api/status")).body.commands;
    await request(app).post("/api/chat").send({ message: "who are you" });
    const after = (await request(app).get("/api/status")).body.commands;
    expect(after).toBe(before + 1);
  });

  it("rejects an empty message with 400", async () => {
    const res = await request(app).post("/api/chat").send({ message: "   " });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("message is required");
  });

  it("rejects a missing message with 400", async () => {
    const res = await request(app).post("/api/chat").send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("message is required");
  });
});

describe("POST /api/command", () => {
  it("runs a valid command", async () => {
    const res = await request(app)
      .post("/api/command")
      .send({ command: "system status" });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.command).toBe("system status");
    expect(typeof res.body.result).toBe("string");
    expect(typeof res.body.timestamp).toBe("string");
  });

  it("rejects an empty command with 400", async () => {
    const res = await request(app).post("/api/command").send({ command: "" });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("command is required");
  });
});

describe("unknown routes", () => {
  it("returns 404 with the contract error shape", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Not found");
  });
});
