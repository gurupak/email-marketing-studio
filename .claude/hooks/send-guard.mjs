#!/usr/bin/env node
// Send guard: a PreToolUse hook for the Resend MCP tools.
//
// Claude Code passes the tool call to this script as JSON on standard input.
// Exit 0 lets the call go ahead. Exit 2 blocks it, and the message we print
// to standard error is shown to Claude as the reason.
//
// Who may receive email is decided by Maillab's guard ("maillab guard"),
// which allows only @example.com and @resend.dev addresses. This script
// passes the tool call to it and uses its answer.
//
// On top of that, a few tools that can reach whole lists of people are
// always blocked here, because maillab guard does not check them.
//
// If anything goes wrong (bad JSON, maillab missing, crashing or giving an
// answer other than 0 or 2), we block. A guard that fails open is not a guard.

import { spawnSync } from "node:child_process";

const ALWAYS_BLOCKED = new Set([
  "send-broadcast",
  "create-automation",
  "send-inbox-draft",
  "send-new-inbox-email",
]);

function block(reason) {
  process.stderr.write(`Send guard blocked this: ${reason}\n`);
  process.exit(2);
}

function allow() {
  process.exit(0);
}

// Any exit code other than 0 or 2 lets the tool call go ahead. So if this
// script crashes for any reason, turn the crash into a block (exit 2).
process.on("uncaughtException", (err) => {
  block(`the guard hit an error (${err?.message ?? err}), so the call was stopped to be safe.`);
});

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("error", () => block("could not read the tool call."));
process.stdin.on("data", (chunk) => (raw += chunk));
process.stdin.on("end", () => {
  let call;
  try {
    call = JSON.parse(raw);
  } catch {
    block("could not read the tool call.");
  }
  if (!call || typeof call !== "object") {
    block("could not read the tool call.");
  }

  // "mcp__resend__send-broadcast" -> "send-broadcast"
  const toolName = String(call.tool_name ?? "");
  if (toolName === "") block("the tool call has no tool name, so I can't check it.");
  const tool = toolName.split("__").pop();

  if (ALWAYS_BLOCKED.has(tool)) {
    block(`${tool} can reach whole lists of people, so it is never allowed here.`);
  }

  // Let Maillab's guard decide.
  const result = spawnSync("maillab", ["guard"], {
    input: raw,
    encoding: "utf8",
    timeout: 15000,
  });

  if (result.error) {
    block(`could not run "maillab guard" (${result.error.message}). Is Maillab installed?`);
  }

  const said = `${result.stderr ?? ""}${result.stdout ?? ""}`.trim();

  if (result.status === 0) allow();
  if (result.status === 2) block(said || "maillab guard refused it.");

  block(
    `maillab guard did not give a clear answer (exit ${result.status ?? result.signal})` +
      (said ? `: ${said}` : "") +
      ", so the call was stopped to be safe.",
  );
});
