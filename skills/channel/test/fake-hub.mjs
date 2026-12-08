// A small stand-in for the mosADD hub, shaped like the real one (mot.keeper/v1):
//   POST /mcp                    MCP over HTTP: initialize, tools/call (mDM_list_contacts, mIRC_list, mDM_list, mIRC_list_messages,
//                                mDM_send, mIRC_post_message)
//   GET  /v1/events/stream       SSE; resumes from Last-Event-ID, else from the server cursor, which moves only on ack
//   POST /v1/events/ack          {message_ids}
// The queue survives the channel process, so a message written while the channel is down is still there when it comes back.
import { createServer } from "node:http";

export async function startFakeHub({ contacts = [], channels = [], streamStatus = 200 } = {}) {
  const queue = []; // { cursor, type, e }
  const sent = []; // mDM_send / mIRC_post_message calls
  const acks = [];
  const streams = new Set();
  const stalled = new Set(); // streams whose network "died" without a reset: open, but nothing gets through any more
  let serverCursor = null; // last acked cursor
  let seq = 0;
  const state = { streamStatus, connects: 0, lastEventIds: [] };

  const frame = (q) => `id: ${q.cursor}\nevent: ${q.type}\ndata: ${JSON.stringify({ ...q.e, cursor: q.cursor, ack_required: true })}\n\n`;
  const idx = (c) => queue.findIndex((q) => q.cursor === c);

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    let body = "";
    for await (const ch of req) body += ch;
    if (url.pathname === "/mcp") {
      const msg = body ? JSON.parse(body) : {};
      res.setHeader("mcp-session-id", "s1");
      res.setHeader("content-type", "application/json");
      if (msg.method === "initialize") return res.end(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result: { protocolVersion: "2025-06-18", capabilities: {} } }));
      if (!msg.id) { res.statusCode = 202; return res.end(); }
      const { name, arguments: a = {} } = msg.params || {};
      let out = {};
      if (name === "mDM_list_contacts") out = { contacts };
      else if (name === "mIRC_list") out = { channels };
      else if (name === "mDM_list" || name === "mIRC_list_messages") {
        out = { messages: queue.filter((q) => (name === "mDM_list" ? q.type === "message.received" && q.e.from_identity_id === a.contact_id : q.e.channel_id === a.channel_id))
          .map((q) => ({ id: q.e.message_id, sender_identity_id: q.e.from_identity_id, text: q.e.text, timestamp: q.e.created_at })) };
      } else if (name === "mDM_send" || name === "mIRC_post_message") { sent.push({ name, ...a }); out = { message_id: `out-${sent.length}` }; }
      return res.end(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result: { content: [{ type: "text", text: JSON.stringify(out) }] } }));
    }
    if (url.pathname === "/v1/events/ack" && req.method === "POST") {
      const ids = JSON.parse(body || "{}").message_ids || [];
      acks.push(...ids);
      for (const id of ids) { const q = queue.find((x) => x.e.message_id === id); if (q && (serverCursor === null || idx(q.cursor) > idx(serverCursor))) serverCursor = q.cursor; }
      res.setHeader("content-type", "application/json");
      return res.end(JSON.stringify({ ok: true, confirmed: ids.length }));
    }
    if (url.pathname === "/v1/events/stream") {
      state.connects++;
      if (state.streamStatus !== 200) { res.statusCode = state.streamStatus; return res.end(JSON.stringify({ error: "stream_requires_agent_line" })); }
      const lei = req.headers["last-event-id"] || url.searchParams.get("after") || null;
      state.lastEventIds.push(lei);
      const from = url.searchParams.get("from") === "now" ? queue.length : (lei ? idx(lei) + 1 : serverCursor ? idx(serverCursor) + 1 : queue.length);
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" });
      res.write(`event: ready\ndata: {}\n\n`);
      for (const q of queue.slice(Math.max(0, from))) res.write(frame(q));
      streams.add(res);
      req.on("close", () => streams.delete(res));
      return;
    }
    res.statusCode = 404; res.end("{}");
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  return {
    url: `http://127.0.0.1:${port}/mcp`, state, sent, acks,
    /** a new message on the hub; pushed to open streams at once */
    push(type, e) {
      const q = { cursor: `${new Date(Date.now() + ++seq).toISOString()}|${e.message_id}`, type, e: { created_at: new Date().toISOString(), ...e } };
      queue.push(q);
      for (const s of streams) if (!stalled.has(s)) s.write(frame(q));
      return q;
    },
    /** the network under every open stream dies silently: sockets stay open, no byte gets through */
    stall: () => { for (const s of streams) stalled.add(s); },
    openStreams: () => streams.size,
    close: () => { for (const s of [...streams, ...stalled]) s.destroy(); return new Promise((r) => server.close(r)); },
  };
}
