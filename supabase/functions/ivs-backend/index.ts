// @ts-nocheck
// Supabase Edge Runtime. Доступ только серверу ИВС.
import { createClient } from "npm:@supabase/supabase-js@2";
const expected = "c3a7312146c3b600ab9ae152d38252a2d35055567a4ef168ecfe6d5110e624ea";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {auth:{persistSession:false}});
const bucket = db.storage.from("ivs-media");
const reply = (data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
Deno.serve(async req=>{
  const token=req.headers.get("x-ivs-token")??"";
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,"0")).join("");
  if(hash!==expected) return reply(null,403);
  const url=new URL(req.url);
  const op=url.searchParams.get("op");
  if(op==="init" && req.method==="POST"){
    const {error}=await db.storage.createBucket("ivs-media",{public:true});
    return reply({ok:!error,message:error?.message});
  }
  if(op==="upload" && req.method==="POST"){
    const path=url.searchParams.get("path")??"";
    if(!/^[a-zA-Z0-9_/-]+\.(jpg|jpeg|png|gif|webp|avif|bmp|pdf|svg|mp4|mov|webm)$/i.test(path))return reply(null,400);
    const bytes=await req.arrayBuffer();
    const {error}=await bucket.upload(path,bytes,{contentType:req.headers.get("content-type")||"application/octet-stream",cacheControl:"31536000",upsert:false});
    return reply({ok:!error,message:error?.message},error?409:200);
  }
  if(op!=="content"&&op!=="accounts")return reply(null,400);
  const table=db.from(op==="accounts"?"ivs_admin_directory":"ivs_content");
  if(req.method==="GET"){
    const {data,error}=await table.select("version,data").eq("id",1).single();
    return reply(data,error?503:200);
  }
  if(req.method!=="POST")return reply(null,405);
  const {version,data}=await req.json();
  if(!Number.isSafeInteger(version)||!data||typeof data!=="object")return reply(null,400);
  const result=await table.update({version:version+1,data}).eq("id",1).eq("version",version).select("version");
  return reply({ok:!!result.data?.length},result.error?503:result.data.length?200:409);
});
