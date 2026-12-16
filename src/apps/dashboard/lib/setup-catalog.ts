export type SetupProduct = {
  id: string; name: string; description: string; price: number; currency: "KES";
  version: number; type: "moderation" | "template" | "business" | "personality";
  features: string[]; exampleCount: number; purchaseCount: number;
  preview: { incoming: string; reply: string };
  originalPrice?:number;promotionName?:string|null;
  isAvailable?:boolean;
};
export function findSetupProduct(products: SetupProduct[], id: string) {
  return products.find((product) => product.id === id);
}
export function formatSetupPrice(product: SetupProduct, currency: "USD" | "KES") {
  if (product.price === 0) return "Free";
  return currency === "KES" ? `KSh ${product.price.toLocaleString("en")}` :
    `≈$${(product.price / 130).toFixed(2)}`;
}
