export type DisplayCurrency = "USD" | "KES";
type Price = {plan_id:string;currency:DisplayCurrency;price_cents:number;additional_seat_price_cents:number};
type Plan = {id:string;currency:string;price_cents:number;additional_seat_price_cents:number};
type Subscription = {billing_currency:DisplayCurrency;billing_amount_cents:number|null;additional_seats:number};
// Display conversion only. Checkout and verified payment records remain in KES.
export function currentSubscriptionPrice(subscription:Subscription|null,plan:Plan|null,prices:Price[],currency:DisplayCurrency):number|null{
 if(!plan)return null;
 let amount=subscription?.billing_amount_cents;
 let basis:string=subscription?.billing_currency??plan.currency;
 if(amount==null){
  const price=prices.find(item=>item.plan_id===plan.id&&item.currency===basis);
  if(price)amount=price.price_cents+Math.max(0,subscription?.additional_seats??0)*price.additional_seat_price_cents;
  else{basis=plan.currency;amount=plan.price_cents+Math.max(0,subscription?.additional_seats??0)*plan.additional_seat_price_cents;}
 }
 if(!Number.isFinite(amount)||amount<0||!['USD','KES'].includes(basis))return null;
 return Math.round(amount*(basis===currency?1:basis==='KES'?1/130:130));
}
