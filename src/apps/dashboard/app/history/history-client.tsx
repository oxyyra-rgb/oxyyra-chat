"use client";

import { Archive, Copy, ExternalLink, Filter, LayoutDashboard, MessageSquareText, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import MobileDashboardMenu from "../mobile-dashboard-menu";
import { SearchButton, SidebarIdentityMenu } from "../sidebar-tools";
import SidebarRecentChats, { SidebarSupportLink } from "../sidebar-recent-chats";

type ReplySource = "moderation" | "workspace";

type ReplyHistoryItem = {
  id: string;
  conversationKey: string;
  source: ReplySource;
  platform: string;
  conversation: string;
  input: string;
  reply: string;
  status: string;
  tone: string | null;
  createdAt: string;
};

type ConversationHistoryGroup = {
  key: string;
  source: ReplySource;
  platform: string;
  conversation: string;
  items: ReplyHistoryItem[];
  latestAt: string;
};

type ModerationSuggestionRow = {
  id: string;
  suggestion_text: string;
  tone: string | null;
  created_at: string;
  reply_generations: unknown;
  moderator_feedback: unknown;
};

type WorkspaceMessageRow = {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  ai_conversations: unknown;
};

export type HistoryUser = {
  organizationId: string;
  displayName: string;
  initials: string;
  organizationName: string;
  organizationInitials: string;
  roleLabel: string;
  adminAccess?: boolean;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function firstRecord(value: unknown) {
  if (Array.isArray(value)) return asRecord(value[0]);
  return asRecord(value);
}

function recordArray(value: unknown) {
  if (!Array.isArray(value)) {
    const record = asRecord(value);
    return record ? [record] : [];
  }
  return value
    .map((entry) => asRecord(entry))
    .filter((entry): entry is Record<string, unknown> => Boolean(entry));
}

function stringValue(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function platformLabel(platform: string) {
  const normalized = platform.toLocaleLowerCase();
  if (normalized.includes("whatsapp")) return "WhatsApp";
  if (normalized.includes("instagram")) return "Instagram";
  if (normalized.includes("telegram")) return "Telegram";
  if (normalized.includes("messenger")) return "Messenger";
  if (normalized === "fake-chat") return "Test inbox";
  return platform || "Chat platform";
}

async function fetchAllPages<T>(
  fetchPage: (from: number, to: number) => Promise<{
    data: T[] | null;
    error: { message?: string } | null;
  }>,
) {
  const pageSize = 500;
  const collected: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await fetchPage(from, from + pageSize - 1);
    if (error) throw new Error(error.message || "history_load_failed");
    const page = data ?? [];
    collected.push(...page);
    if (page.length < pageSize) return collected;
  }
}

export default function HistoryClient({ data }: { data: HistoryUser }) {
  const requestedQuery = useSearchParams().get("q")?.slice(0, 160) ?? "";
  const supabase = useMemo(() => createClient(), []);
  const [items, setItems] = useState<ReplyHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState(requestedQuery);
  const [source, setSource] = useState<"all" | ReplySource>("all");
  const [status, setStatus] = useState<"all" | "used" | "generated">("all");
  const [selected, setSelected] =
    useState<ConversationHistoryGroup | null>(null);

  useEffect(() => setQuery(requestedQuery), [requestedQuery]);

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      setLoading(true);
      setError("");
      try {
        const [moderationRows, workspaceRows] = await Promise.all([
          fetchAllPages<ModerationSuggestionRow>(async (from, to) => {
            const { data: page, error: pageError } = await supabase
              .from("reply_suggestions")
              .select(
                `
                  id,
                  suggestion_text,
                  tone,
                  created_at,
                  reply_generations!inner(
                    organization_id,
                    requested_by,
                    latest_customer_message,
                    conversations(id,platform,customer_label,external_conversation_id)
                  ),
                  moderator_feedback(action,final_reply,created_at)
                `,
              )
              .order("created_at", { ascending: false })
              .range(from, to);
            return {
              data: page as unknown as ModerationSuggestionRow[] | null,
              error: pageError,
            };
          }),
          fetchAllPages<WorkspaceMessageRow>(async (from, to) => {
            const { data: page, error: pageError } = await supabase
              .from("ai_messages")
              .select(
                `
                  id,
                  conversation_id,
                  role,
                  content,
                  created_at,
                  ai_conversations!inner(organization_id,title)
                `,
              )
              .order("created_at", { ascending: true })
              .range(from, to);
            return {
              data: page as unknown as WorkspaceMessageRow[] | null,
              error: pageError,
            };
          }),
        ]);

        if (cancelled) return;

        const moderationItems = moderationRows
          .map((row): ReplyHistoryItem | null => {
            const generation = firstRecord(row.reply_generations);
            if (!generation) return null;
            if (
              data.organizationId &&
              stringValue(generation.organization_id) !== data.organizationId
            ) {
              return null;
            }
            const conversation = firstRecord(generation.conversations);
            const feedback = recordArray(row.moderator_feedback).sort(
              (left, right) =>
                new Date(stringValue(right.created_at)).getTime() -
                new Date(stringValue(left.created_at)).getTime(),
            )[0];
            const platform = stringValue(conversation?.platform, "Chat platform");

            return {
              id: `moderation-${row.id}`,
              conversationKey: `moderation-${stringValue(
                conversation?.id,
                stringValue(conversation?.external_conversation_id, row.id),
              )}`,
              source: "moderation",
              platform: platformLabel(platform),
              conversation:
                stringValue(conversation?.customer_label) ||
                stringValue(
                  conversation?.external_conversation_id,
                  "Moderated conversation",
                ),
              input: stringValue(generation.latest_customer_message),
              reply:
                stringValue(feedback?.final_reply) || row.suggestion_text,
              status: stringValue(feedback?.action, "generated"),
              tone: row.tone,
              createdAt: row.created_at,
            };
          })
          .filter((item): item is ReplyHistoryItem => Boolean(item));

        const latestUserByConversation = new Map<string, string>();
        const workspaceItems: ReplyHistoryItem[] = [];
        for (const row of workspaceRows) {
          const conversation = firstRecord(row.ai_conversations);
          if (!conversation) continue;
          if (
            data.organizationId &&
            stringValue(conversation.organization_id) !== data.organizationId
          ) {
            continue;
          }
          if (row.role === "user") {
            latestUserByConversation.set(row.conversation_id, row.content);
            continue;
          }
          workspaceItems.push({
            id: `workspace-${row.id}`,
            conversationKey: `workspace-${row.conversation_id}`,
            source: "workspace",
            platform: "Oxyyra AI",
            conversation: stringValue(
              conversation.title,
              "AI conversation",
            ),
            input:
              latestUserByConversation.get(row.conversation_id) ??
              "Earlier message in this conversation",
            reply: row.content,
            status: "answered",
            tone: null,
            createdAt: row.created_at,
          });
        }

        setItems(
          [...moderationItems, ...workspaceItems].sort(
            (left, right) =>
              new Date(right.createdAt).getTime() -
              new Date(left.createdAt).getTime(),
          ),
        );
      } catch {
        if (!cancelled) {
          setError(
            "Oxyyra could not load the complete reply history. Refresh and try again.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadHistory();
    return () => {
      cancelled = true;
    };
  }, [data.organizationId, supabase]);

  const matchingItems = items.filter((item) => {
    if (source !== "all" && item.source !== source) return false;
    if (
      status === "used" &&
      !["inserted", "edited", "selected", "answered"].includes(item.status)
    ) {
      return false;
    }
    if (status === "generated" && item.status !== "generated") return false;
    const search = query.trim().toLocaleLowerCase();
    if (!search) return true;
    return [
      item.platform,
      item.conversation,
      item.input,
      item.reply,
      item.status,
      item.tone ?? "",
    ]
      .join(" ")
      .toLocaleLowerCase()
      .includes(search);
  });

  const filteredGroups = Array.from(
    matchingItems.reduce((groups, item) => {
      const existing = groups.get(item.conversationKey);
      if (existing) {
        existing.items.push(item);
        if (
          new Date(item.createdAt).getTime() >
          new Date(existing.latestAt).getTime()
        ) {
          existing.latestAt = item.createdAt;
        }
      } else {
        groups.set(item.conversationKey, {
          key: item.conversationKey,
          source: item.source,
          platform: item.platform,
          conversation: item.conversation,
          items: [item],
          latestAt: item.createdAt,
        });
      }
      return groups;
    }, new Map<string, ConversationHistoryGroup>()),
  )
    .map(([, group]) => ({
      ...group,
      items: group.items.sort(
        (left, right) =>
          new Date(right.createdAt).getTime() -
          new Date(left.createdAt).getTime(),
      ),
    }))
    .sort(
      (left, right) =>
        new Date(right.latestAt).getTime() -
        new Date(left.latestAt).getTime(),
    );

  const moderationCount = items.filter(
    (item) => item.source === "moderation",
  ).length;
  const workspaceCount = items.filter(
    (item) => item.source === "workspace",
  ).length;
  const usedCount = items.filter((item) =>
    ["inserted", "edited", "selected", "answered"].includes(item.status),
  ).length;

  return (
    <main className="app-shell history-shell">
      <MobileDashboardMenu />
      <aside className="sidebar">
        <div className="brand">
          <img src="/oxyyra-mark.svg" alt="" />
          <strong>Oxyyra</strong>
          <span className="product-pill">Chat</span>
        </div>

        <SidebarIdentityMenu workspace initials={data.organizationInitials} name={data.organizationName} detail="Primary workspace" />

        

        <SearchButton />
        <nav>
          <div className="nav-group">
            <p>Workspace</p>
            <Link className="nav-item" href="/">
              <LayoutDashboard size={17} />
              <span>Overview</span>
            </Link>
            <Link className="nav-item" href="/workspace">
              <Sparkles size={17} />
              <span>AI workspace</span>
            </Link>
            <Link className="nav-item active" href="/history">
              <MessageSquareText size={17} />
              <span>Reply history</span>
              {items.length > 0 && <b>{items.length}</b>}
            </Link>
          </div>
          <SidebarRecentChats />
        </nav>

        <div className="sidebar-bottom">
          <SidebarSupportLink />
          <SidebarIdentityMenu initials={data.initials} name={data.displayName} detail={data.roleLabel} adminAccess={data.adminAccess} />
        </div>
      </aside>

      <section className="main-panel history-main">
        <header className="topbar">
          <div className="breadcrumb">
            <MessageSquareText size={15} />
            <span>/</span>
            <strong>Reply history</strong>
          </div>
        </header>

        <div className="history-page-content">
          <div className="history-page-heading">
            <div>
              <p className="eyebrow">EVERY OXYYRA RESPONSE</p>
              <h1>Reply history</h1>
              <p>
                One searchable record of workspace answers and moderated chat
                suggestions.
              </p>
            </div>
            <div className="history-summary">
              <span>
                <strong>{items.length}</strong>
                All replies
              </span>
              <span>
                <strong>{moderationCount}</strong>
                Moderation
              </span>
              <span>
                <strong>{workspaceCount}</strong>
                Workspace
              </span>
              <span>
                <strong>{usedCount}</strong>
                Used
              </span>
            </div>
          </div>

          <div className="reply-history-controls">
            <label>
              <Search size={16} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search replies, conversations, or messages"
              />
            </label>
            <div className="history-filter-group">
              <Filter size={14} />
              {(["all", "moderation", "workspace"] as const).map((value) => (
                <button
                  className={source === value ? "active" : ""}
                  key={value}
                  onClick={() => setSource(value)}
                >
                  {value === "all"
                    ? "All sources"
                    : value === "moderation"
                      ? "Chat moderation"
                      : "AI workspace"}
                </button>
              ))}
            </div>
            <div className="history-filter-group">
              {(["all", "used", "generated"] as const).map((value) => (
                <button
                  className={status === value ? "active" : ""}
                  key={value}
                  onClick={() => setStatus(value)}
                >
                  {value === "all"
                    ? "Any status"
                    : value === "used"
                      ? "Used"
                      : "Generated only"}
                </button>
              ))}
            </div>
          </div>

          {error && <div className="history-page-error">{error}</div>}

          <section className="reply-history-list">
            <header>
              <span>Conversation</span>
              <span>Source</span>
              <span>Latest message / prompt</span>
              <span>Latest Oxyyra reply</span>
              <span>Replies</span>
              <span>Last activity</span>
            </header>

            {loading ? (
              <div className="reply-history-empty">
                <i />
                <strong>Loading complete history</strong>
                <span>Collecting workspace and moderation replies…</span>
              </div>
            ) : filteredGroups.length === 0 ? (
              <div className="reply-history-empty">
                <Archive size={22} />
                <strong>No matching replies</strong>
                <span>
                  {items.length
                    ? "Try changing your search or filters."
                    : "Generated replies will appear here automatically."}
                </span>
              </div>
            ) : (
              filteredGroups.map((group) => {
                const latest = group.items[0];
                return (
                <button
                  className="reply-history-row"
                  key={group.key}
                  onClick={() => setSelected(group)}
                >
                  <span className="history-source-cell">
                    <i className={group.source}>
                      {group.source === "workspace" ? (
                        <Sparkles size={14} />
                      ) : (
                        <MessageSquareText size={14} />
                      )}
                    </i>
                    <span>
                      <strong>{group.conversation}</strong>
                      <small>Open complete conversation log</small>
                    </span>
                  </span>
                  <span className="conversation-source-label">
                    <b>{group.platform}</b>
                    <small>
                      {group.source === "workspace"
                        ? "AI workspace"
                        : "Chat moderation"}
                    </small>
                  </span>
                  <span className="history-copy-cell">{latest.input}</span>
                  <span className="history-copy-cell reply">{latest.reply}</span>
                  <span className="conversation-reply-count">
                    {group.items.length}
                  </span>
                  <time>
                    {new Intl.DateTimeFormat("en", {
                      month: "short",
                      day: "numeric",
                      year:
                        new Date(group.latestAt).getFullYear() ===
                        new Date().getFullYear()
                          ? undefined
                          : "numeric",
                    }).format(new Date(group.latestAt))}
                  </time>
                </button>
                );
              })
            )}
          </section>
        </div>
      </section>

      {selected && (
        <div
          className="reply-detail-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <article className="reply-detail-card">
            <header>
              <div>
                <span className={selected.source}>
                  {selected.source === "workspace" ? (
                    <Sparkles size={17} />
                  ) : (
                    <MessageSquareText size={17} />
                  )}
                </span>
                <div>
                  <strong>{selected.conversation}</strong>
                  <small>
                    {selected.platform} · {selected.items.length}{" "}
                    {selected.items.length === 1 ? "reply" : "replies"}
                  </small>
                </div>
              </div>
              <button onClick={() => setSelected(null)}>
                <X size={17} />
              </button>
            </header>
            <div className="conversation-log">
              {[...selected.items]
                .sort(
                  (left, right) =>
                    new Date(left.createdAt).getTime() -
                    new Date(right.createdAt).getTime(),
                )
                .map((item) => (
                  <section className="conversation-log-entry" key={item.id}>
                    <header>
                      <time>{new Date(item.createdAt).toLocaleString()}</time>
                      <span className={`reply-status ${item.status}`}>
                        {item.status}
                      </span>
                      {item.tone && <b>{item.tone}</b>}
                    </header>
                    <p>INCOMING MESSAGE / PROMPT</p>
                    <div>{item.input}</div>
                    <p>OXYYRA REPLY</p>
                    <div className="selected-reply">{item.reply}</div>
                    <button
                      onClick={() => navigator.clipboard.writeText(item.reply)}
                    >
                      <Copy size={14} /> Copy reply
                    </button>
                  </section>
                ))}
            </div>
            <footer>
              <span>Complete conversation log</span>
              <time>{new Date(selected.latestAt).toLocaleString()}</time>
              <ExternalLink size={13} />
            </footer>
          </article>
        </div>
      )}
    </main>
  );
}
