import {accessFailure,PageAccessError,pageOrigin} from './page-access';
// This function is serialized by chrome.scripting. Keep every helper inside it.
// Return structural metadata only: never text, HTML, field values or arbitrary attributes.
export function collectPageStructure() {
  const limits = { elements: 12000, roots: 40, samples: 30, depth: 8 };
  const counts = { elements: 0, editors: 0, visibleEditors: 0, candidates: 0,
    frames: 0, inaccessibleFrames: 0, openShadowRoots: 0 };
  const editors: Array<{ scope: string; path: string; kind: string; visible: boolean; writable: boolean }> = [];
  const candidates: Array<{ scope: string; path: string; signal: string; children: number; visible: boolean }> = [];
  const scopes: Array<{ scope: string; kind: string; ready: string }> = [];
  let truncated = false;
  const standardTags = new Set("html body main section article div span p ul ol li table tbody tr td textarea input form footer header iframe frame button aside nav a label select option h1 h2 h3".split(" "));
  const pathFor = (element: Element) => {
    const parts: string[] = [];
    let current: Element | null = element;
    while (current && parts.length < 7) {
      const tag = current.localName;
      let index = 1;
      for (let sibling = current.previousElementSibling; sibling; sibling = sibling.previousElementSibling) index++;
      parts.unshift(`${standardTags.has(tag) ? tag : "*"}:nth-child(${index})`);
      current = current.parentElement;
    }
    return `${current ? "… > " : ""}${parts.join(" > ")}`;
  };
  const isVisible = (element: Element) => {
    const view = element.ownerDocument.defaultView;
    const style = view?.getComputedStyle(element);
    return element.getClientRects().length > 0 && style?.visibility !== "hidden" && style?.display !== "none";
  };
  const scan = (root: Document | ShadowRoot, scope: string, depth: number, ancestorsVisible = true) => {
    if (depth > limits.depth || scopes.length >= limits.roots || counts.elements >= limits.elements) {
      truncated = true;
      return;
    }
    const doc = root.nodeType === 9 ? root as Document : root.ownerDocument!;
    scopes.push({ scope, kind: root.nodeType === 9 ? "document" : "open-shadow-root", ready: doc.readyState });
    const walker = doc.createTreeWalker(root, 1);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      if (counts.elements >= limits.elements) { truncated = true; break; }
      counts.elements++;
      const element = node as HTMLElement;
      const tag = element.localName;
      const role = element.getAttribute("role");
      const editable = element.getAttribute("contenteditable");
      const editor = tag === "textarea" || (tag === "input" && ["text", "search"].includes((element as HTMLInputElement).type))
        || editable === "true" || editable === "" || editable === "plaintext-only";
      if (editor) {
        counts.editors++;
        const visible = ancestorsVisible && isVisible(element);
        if (visible) counts.visibleEditors++;
        if (editors.length < limits.samples) editors.push({ scope, path: pathFor(element),
          kind: tag === "input" || tag === "textarea" ? tag : "contenteditable", visible,
          writable: !element.hasAttribute("disabled") && !element.hasAttribute("readonly") && element.getAttribute("aria-disabled") !== "true" });
      }
      // Class/id values help select candidates but are never included in the report.
      const chatHint = /chat|message|conversation/i.test(`${element.id} ${element.getAttribute("class") ?? ""}`);
      const signal = ["log", "feed"].includes(role ?? "") ? "chat-role"
        : element.hasAttribute("data-message-id") ? "message-attribute"
        : chatHint ? "chat-naming" : "";
      if (signal) {
        counts.candidates++;
        if (candidates.length < limits.samples) candidates.push({ scope, path: pathFor(element), signal,
          children: element.childElementCount, visible: ancestorsVisible && isVisible(element) });
      }
      if (element.shadowRoot) {
        counts.openShadowRoots++;
        scan(element.shadowRoot, `${scope}/shadow-${counts.openShadowRoots}`, depth + 1, ancestorsVisible && isVisible(element));
      }
      if (tag === "iframe" || tag === "frame") {
        counts.frames++;
        const frameScope = `${scope}/frame-${counts.frames}`;
        try {
          const frameDoc = (element as HTMLIFrameElement).contentDocument;
          if (frameDoc?.documentElement) scan(frameDoc, frameScope, depth + 1, ancestorsVisible && isVisible(element));
          else counts.inaccessibleFrames++;
        } catch { counts.inaccessibleFrames++; }
      }
    }
  };
  scan(document, "main", 0);
  return {
    site: location.origin,
    readerConfigured: location.origin === "https://web.whatsapp.com"
      || (location.origin === "https://agents.moderationinterface.com" && location.pathname.startsWith("/chat/")),
    counts, editors, candidates, scopes, truncated,
    sampleLimit: limits.samples,
    limitations: ["Only loaded DOM elements are inspected; virtualized history may be absent.",
      "Cross-origin frames and closed shadow roots are not inspected.",
      "Candidate containers are hints, not verified messages."],
  };
}

export type PageInspection = ReturnType<typeof collectPageStructure> & {
  reader?: { platform: string; rootFound: boolean; messageNodes: number;
    incomingNodes: number; outgoingNodes: number; sessionFound?: boolean; composerFound?: boolean };
  chattoolStructure?: ReturnType<typeof import("./chattool").getChatToolStructure>;
};
export type InspectionReport = {
  format: "oxyyra-page-inspection-v1";
  extensionVersion: string;
  inspectedAt: string;
  page: PageInspection;
};

// Do not display raw browser errors: they may contain private URLs or page data.
export function inspectionFailureMessage(cause: unknown): string {
  return accessFailure(cause).message;
}

export async function inspectActivePage(): Promise<InspectionReport> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) throw new Error("Open the chat website in a browser tab first.");
  if (tab.url && !pageOrigin(tab.url)) {
    throw new PageAccessError('INSPECT_RESTRICTED',{id:tab.id});
  }
  let page: PageInspection | undefined;
  // A registered reader can inspect without another scripting injection. This is
  // particularly useful when a Chromium derivative exposes scripting inconsistently.
  try {
    const response = await chrome.tabs.sendMessage(tab.id, { type: "OXYYRA_INSPECT_PAGE" });
    if (response?.page?.site && response.page.counts && response.page.scopes) page = response.page;
  } catch { /* No registered reader; use temporary activeTab access below. */ }
  if (!page) {
    try {
      if (!chrome.scripting?.executeScript) throw new Error("scripting API unavailable");
      const results = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: collectPageStructure });
      page = results[0]?.result;
    } catch (cause) {
      throw accessFailure(cause,tab);
    }
  }
  if (!page) throw new Error("The page returned no report. Wait for it to finish loading, then try again.");
  const [current] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (current?.id !== tab.id || (tab.url && current.url && tab.url !== current.url)) {
    throw new Error("The active page changed during inspection. Run Inspect this chat on the intended page again.");
  }
  return { format: "oxyyra-page-inspection-v1", extensionVersion: chrome.runtime.getManifest().version,
    inspectedAt: new Date().toISOString(), page };
}
