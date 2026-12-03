#!/usr/bin/env node
// Email check: a PostToolUse hook for Write and Edit.
//
// When the file just written is an email (a .md file in an emails/ folder
// under campaigns/), run "maillab check" on it. If it finds problems, print
// them to standard error and exit 2, so Claude sees them and can fix them.
// Any other file: exit 0 and say nothing.

import { spawnSync } from "node:child_process";
import path from "node:path";

function report(message) {
  process.stderr.write(message.trimEnd() + "\n");
  process.exit(2);
}

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => (raw += chunk));
process.stdin.on("end", () => {
  let call;
  try {
    call = JSON.parse(raw);
  } catch {
    process.exit(0); // nothing we can check
  }

  const filePath = String(call?.tool_input?.file_path ?? "");
  if (filePath === "") process.exit(0);

  const projectDir = process.env.CLAUDE_PROJECT_DIR || call.cwd || process.cwd();
  const relative = path.relative(projectDir, path.resolve(projectDir, filePath));
  const parts = relative.split(path.sep);

  // An email: campaigns/<...>/emails/<name>.md
  const isEmail =
    parts[0] === "campaigns" &&
    parts.slice(1, -1).includes("emails") &&
    relative.endsWith(".md");
  if (!isEmail) process.exit(0);

  const result = spawnSync("maillab", ["check", relative], {
    cwd: projectDir,
    encoding: "utf8",
    timeout: 15000,
  });

  if (result.error) {
    report(`Could not run "maillab check" on ${relative}: ${result.error.message}`);
  }
  if (result.status === 0) process.exit(0);

  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  report(`maillab check found problems in ${relative}:\n${output || "(no details given)"}`);
});
