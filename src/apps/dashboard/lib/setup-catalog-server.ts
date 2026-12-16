import "server-only";
import type { createClient } from "./supabase/server";
import type { SetupProduct } from "./setup-catalog";
import type {Quote} from "../../../packages/shared/src/commerce";
type Client = Awaited<ReturnType<typeof createClient>>;
const columns = "id,name,description,category,version,price_cents,features,preview,example_count,purchase_count,storage_bucket,storage_path,content_sha256,is_available";
function display(row: Record<string, any>): SetupProduct {
  return { id: row.id, name: row.name, description: row.description, type: row.category,
    price: row.price_cents / 100, currency: "KES", version: row.version,
    features: Array.isArray(row.features) ? row.features : [], preview: row.preview,
    exampleCount: row.example_count, purchaseCount: row.purchase_count,isAvailable:row.is_available };
}
export async function listSetupProducts(client: Client) {
  const { data, error } = await client.from("ai_setup_products").select(columns).eq("is_available", true).order("name");
  if (error) throw new Error("setup_catalog_unavailable");
  const quotes=await client.rpc("my_commerce_quotes",{p_scope:"store"});
  if(quotes.error)throw new Error("setup_catalog_unavailable");
  return (data ?? []).map(row=>{const product=display(row),quote=(quotes.data as Record<string,Quote>)?.[product.id];return quote?{...product,originalPrice:product.price,price:quote.amount_cents/100,promotionName:quote.promotion_name}:product;});
}
export async function getSetupProduct(client: Client, id: string,includePurchased=false) {
  if (!/^[a-z][a-z0-9-]{0,79}$/.test(id)) return null;
  let query=client.from("ai_setup_products").select(columns).eq("id",id);
  if(!includePurchased)query=query.eq("is_available",true);
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error("setup_catalog_unavailable");
  return data ? { product: display(data), path: data.storage_path as string, bucket: data.storage_bucket as string, hash: data.content_sha256 as string | null } : null;
}
