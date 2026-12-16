// Storage contents are server-only; never import paid files into client components.
import "server-only";
import { createHash } from "node:crypto";
import { MAX_SETUP_BYTES, parseAiSetup } from "./ai-setup";
import { getSetupProduct } from "./setup-catalog-server";
import type { createClient } from "./supabase/server";

type StorageClient = Awaited<ReturnType<typeof createClient>>;
export const SETUP_BUCKET = "ai-setups";
const TEMPLATE_PATH = "templates/blank-template/v1.json";

async function readSetupFile(client: StorageClient, path: string, hash?: string | null) {
  const { data, error } = await client.storage.from(SETUP_BUCKET).download(path);
  if (error || !data || data.size > MAX_SETUP_BYTES) {
    throw new Error("setup_file_unavailable");
  }
  const contents = await data.text();
  if (hash && createHash("sha256").update(contents).digest("hex") !== hash) throw new Error("setup_file_being_updated");
  // Validate before downloads or activation; never silently truncate or substitute.
  return { contents, setup: parseAiSetup(contents) };
}

export async function getTemplateFile(client: StorageClient) {
  const item = await getSetupProduct(client, "blank-template");
  return readSetupFile(client, item?.path ?? TEMPLATE_PATH, item?.hash);
}

export async function getShopSetup(id: string, client: StorageClient) {
  const item = await getSetupProduct(client, id,true);
  if (!item || item.product.type === "template") throw new Error("setup_not_found");
  if (
    item.bucket !== SETUP_BUCKET || !item.path || item.path.includes("..") ||
    !/^[a-zA-Z0-9_/-]+\.json$/.test(item.path)
  ) throw new Error("setup_file_unavailable");
  // This client uses the purchaser's session, not a service-role credential.
  // Storage RLS independently verifies ownership, even for direct object requests.
  return { ...(await readSetupFile(client, item.path, item.hash)), version: item.product.version };
}
