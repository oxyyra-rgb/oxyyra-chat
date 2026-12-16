import {createClient} from '@supabase/supabase-js';
export async function POST(request:Request){
 const token=new URL(request.url).searchParams.get('token')??'';
 if(!/^[a-f0-9]{64}$/.test(token))return new Response('Invalid unsubscribe link.',{status:400});
 const client=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(url,init)=>fetch(url,{...init,signal:AbortSignal.timeout(10000)})}});
 const {error}=await client.rpc('marketing_unsubscribe',{p_token:token});
 if(error)return new Response('Please try again shortly.',{status:503,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
 if(request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')&&(await request.text()).includes('List-Unsubscribe=One-Click'))return new Response('Unsubscribed.',{headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
 return new Response(null,{status:303,headers:{Location:'https://chat.oxyyra.com/email/unsubscribe?done=1','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
}
