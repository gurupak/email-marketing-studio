# Email Studio

This studio is for planning and writing email campaigns for a small business.

## Folders

- `brand/`: the business's voice, tone, colours, logo and key messages.
- `leads/`: information about who we're writing to (audience notes and segments, not real mailing lists).
- `campaigns/`: one subfolder per campaign, holding its plan and the emails for it.
- `notes/`: research, decisions and anything worth remembering.

## Rules

- Write in plain English. Use short sentences and everyday words, and avoid jargon.
- Never send email to real people. Draft and preview only. Tests go to test addresses I give you.
  - Practice sends go only to addresses ending in `@example.com` or `@resend.dev`. Nothing else.
  - Maillab's guard (`maillab guard`) decides. The send guard hook (`.claude/hooks/send-guard.mjs`) passes every Resend tool call to it. It also always blocks tools that can reach whole lists (broadcasts, automations, inbox sends).
- After any email under `campaigns/` is written or edited, a hook runs `maillab check` on it. Fix the problems it reports.
- Ask me before deleting anything.

@brand/voice.md
