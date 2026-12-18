# ADR-006: Form-free member chat that polls every 5 seconds
Date: 2026-12-16 · Status: Accepted

## Context
The client wanted chat with no form to fill in. Members are already signed
in, so we know who they are.

## Decision
The chat bubble is only shown to approved members. It opens straight to a
message box; name and email come from the member's profile. Conversations
are tied to the member's account, so chat follows them across devices. The
widget asks the server for new messages every 5 seconds; staff answer from
Admin → Live chat.

## Consequences
- Simple and free: no realtime service or websockets to run.
- Replies can take up to about 5 seconds to appear, and an open chat makes a
  small request every 5 seconds. If usage grows, switch to Supabase Realtime
  (new ADR).
- No email alert for new chats until an email service is added.
