/** Bounded SSE decoder shared by the provider transport and browser client. */
export async function* readEventStream(response: Response) {
  if (!response.body) throw new Error("generation_stream_missing");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "", bytes = 0, finished = false;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) { finished = true; buffer += decoder.decode(); }
      else {
        bytes += chunk.value.byteLength;
        if (bytes > 2_000_000) throw new Error("generation_stream_limit");
        buffer += decoder.decode(chunk.value, {stream: true});
      }
      let match: RegExpExecArray | null;
      while ((match = /\r?\n\r?\n/.exec(buffer))) {
        const frame = buffer.slice(0, match.index);
        buffer = buffer.slice(match.index + match[0].length);
        if (frame.length > 262_144) throw new Error("generation_stream_limit");
        let event = "message";
        const data: string[] = [];
        for (const line of frame.split(/\r?\n/)) {
          if (line.startsWith("event:")) event = line.slice(6).trim();
          if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
        }
        if (data.length) yield {event, data: data.join("\n")};
      }
      if (buffer.length > 262_144) throw new Error("generation_stream_limit");
      if (finished) {
        if (buffer.trim()) throw new Error("generation_stream_incomplete");
        break;
      }
    }
  } finally {
    if (!finished) await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export type WorkspaceReply = {reply: string; profileContextKey?: string; error?: string};

export async function readWorkspaceReply(response: Response, onText: (text: string) => void): Promise<WorkspaceReply> {
  let result: WorkspaceReply | undefined;
  for await (const frame of readEventStream(response)) {
    const data: unknown = JSON.parse(frame.data);
    if (!data || typeof data !== "object") throw new Error("generation_stream_invalid");
    const value = data as Record<string, unknown>;
    if (frame.event === "error") throw new Error(typeof value.error === "string" ? value.error : "workspace_chat_failed");
    if (frame.event === "delta") {
      if (result || typeof value.text !== "string" || value.text.length > 32_000) throw new Error("generation_stream_invalid");
      onText(value.text);
    }
    if (frame.event === "done") {
      if (result || typeof value.reply !== "string" || !value.reply.trim() || value.reply.length > 32_000 ||
        (value.profileContextKey !== undefined && (typeof value.profileContextKey !== "string" || !/^[a-f0-9]{64}$/.test(value.profileContextKey)))) throw new Error("generation_stream_invalid");
      result = {reply: value.reply, profileContextKey: value.profileContextKey as string | undefined};
    }
  }
  if (!result) throw new Error("generation_stream_incomplete");
  return result;
}
