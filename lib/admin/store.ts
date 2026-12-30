// Server-only content repository. CAS protects whole-row changes.
import "server-only";
import { cache } from "react";
import { AsyncLocalStorage } from "node:async_hooks";
import { contentConfigured } from "./backend";
import { postgresConfigured, readContentRow, writeContentRow } from "./postgres";
import { supabaseAdmin, supabaseConfigured } from "./supabase";
import { rebaseChanges, type Content, type Change } from "./store-conflicts";
import { errorText, logServer } from "./server-log";

type Snapshot = { version: number; data: Content; exists: boolean; failed?: boolean };
type State = { current: Snapshot | null; pending?: Map<string, Change> };
const empty = (failed = false): Snapshot => ({ version: 0, data: {}, exists: false, failed });
const requestContext = new AsyncLocalStorage<State>();
const renderState = cache((): State => ({ current: null }));
const state = () => requestContext.getStore() ?? renderState();
export function withStoreRequest<T>(fn: () => Promise<T>): Promise<T> {
  return requestContext.getStore() ? fn() : requestContext.run({ current: null }, fn);
}
function asContent(payload: unknown): Content {
  return payload && typeof payload === "object" && !Array.isArray(payload) ? payload as Content : {};
}
async function fetchSnapshot(): Promise<Snapshot> {
  if (!contentConfigured()) return empty(true);
  try {
    if (postgresConfigured()) {
      const row = await readContentRow();
      if (!row) return empty();
      return { version: Number(row.version ?? 0), data: asContent(row.data), exists: true };
    }
    const { data, error } = await supabaseAdmin().from("ivs_content").select("version,data").eq("id",1).maybeSingle();
    if (error) {
      logServer("error", "content", "база недоступна: " + error.message);
      return empty(true);
    }
    if (!data) return empty();
    return { version: Number(data.version ?? 0), data: asContent(data.data), exists: true };
  } catch (error) {
    logServer("error", "content", "база недоступна: " + errorText(error));
    return empty(true);
  }
}
async function loadSnapshot(): Promise<Snapshot> {
  const ctx=state();
  if (!ctx.current) ctx.current=await fetchSnapshot();
  return ctx.current;
}
function assertWritable(snapshot: Snapshot) {
  if (!snapshot.exists || snapshot.failed) throw new Error("Контент недоступен. Проверьте подключение и инициализацию базы.");
}
async function saveSnapshot(snapshot: Snapshot, data: Content): Promise<boolean> {
  assertWritable(snapshot);
  if (postgresConfigured()) {
    if (!await writeContentRow(snapshot.version, data, snapshot.version + 1)) return false;
    state().current={version:snapshot.version+1,data,exists:true};
    return true;
  }
  if (!supabaseConfigured()) throw new Error("Не получилось сохранить контент в базе");
  const result = await supabaseAdmin().from("ivs_content").update({version:snapshot.version+1,data}).eq("id",1).eq("version",snapshot.version).select("version");
  if (result.error) throw new Error("Не получилось сохранить контент в базе");
  if (!result.data?.length) return false;
  state().current={version:snapshot.version+1,data,exists:true};
  return true;
}
const pause=(attempt:number)=>new Promise(resolve=>setTimeout(resolve,20*(attempt+1)));
async function commitChanges(base: Snapshot, changes: Change[]) {
  if (!changes.length) return;
  assertWritable(base);
  let current=base;
  for(let attempt=0;attempt<6;attempt++){
    assertWritable(current);
    const next=rebaseChanges(base.data,current.data,changes);
    if(await saveSnapshot(current,next)) return;
    await pause(attempt);
    current=await fetchSnapshot();
  }
  throw new Error("Контент сейчас сохраняет другой редактор. Повторите действие.");
}
// All writes in an admin action are staged and committed atomically, including linked collections.
export async function withStoreTransaction<T>(fn:()=>Promise<T>):Promise<T>{
  return withStoreRequest(async()=>{
    const ctx=state();
    if(ctx.pending) return fn();
    const base=await loadSnapshot();
    assertWritable(base);
    ctx.pending=new Map();
    try {
      const result=await fn();
      await commitChanges(base,[...ctx.pending.values()]);
      return result;
    }finally{ctx.pending=undefined;}
  });
}
export async function contentConnected():Promise<boolean>{
  const snapshot=await fetchSnapshot();
  return snapshot.exists&&!snapshot.failed;
}
export async function hasStoreKey(key:string):Promise<boolean>{
  const pending=state().pending?.get(key);
  if(pending)return !pending.remove;
  return Object.prototype.hasOwnProperty.call((await loadSnapshot()).data,key);
}
export async function readStore<T>(key:string,fallback:T):Promise<T>{
  const pending=state().pending?.get(key);
  if(pending)return structuredClone((pending.remove?fallback:pending.value) as T);
  const snapshot=await loadSnapshot();
  return structuredClone(Object.prototype.hasOwnProperty.call(snapshot.data,key)?snapshot.data[key] as T:fallback);
}
export async function writeStore(key:string,value:unknown){
  const change={key,value:structuredClone(value)};
  const ctx=state();
  if(ctx.pending){ctx.pending.set(key,change);return;}
  await commitChanges(await loadSnapshot(),[change]);
}
export async function resetStore(key:string){
  const change={key,value:undefined,remove:true};
  const ctx=state();
  if(ctx.pending){ctx.pending.set(key,change);return;}
  await commitChanges(await loadSnapshot(),[change]);
}
// For append/delete operations, recompute on every CAS retry rather than rejecting concurrent submissions.
export async function updateStore<T>(key:string,fallback:T,update:(value:T)=>T){
  for(let attempt=0;attempt<6;attempt++){
    const snapshot=await fetchSnapshot();
    assertWritable(snapshot);
    const current=structuredClone(Object.prototype.hasOwnProperty.call(snapshot.data,key)?snapshot.data[key] as T:fallback);
    const value=update(current);
    if(await saveSnapshot(snapshot,{...snapshot.data,[key]:value}))return;
    await pause(attempt);
  }
  throw new Error("Контент сейчас сохраняет другой редактор. Повторите действие.");
}
