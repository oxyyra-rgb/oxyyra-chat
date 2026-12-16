import "server-only";
import { headers } from "next/headers";
export async function displayCurrency(): Promise<"USD" | "KES"> {
  // Display only. Checkout amounts and currency are determined on the server.
  return (await headers()).get("x-vercel-ip-country") === "KE" ? "KES" : "USD";
}
