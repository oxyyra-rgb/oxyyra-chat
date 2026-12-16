import {createClient} from "../../../lib/supabase/server";
export const dynamic="force-dynamic";
export async function GET(){const client=await createClient();const {data:{user}}=await client.auth.getUser();if(!user)return Response.json({signedIn:false},{headers:{"Cache-Control":"no-store"}});const {data,error}=await client.rpc("current_client_session_valid");return Response.json({signedIn:true,valid:!error&&data===true},{status:error?503:data?200:401,headers:{"Cache-Control":"no-store"}});}
