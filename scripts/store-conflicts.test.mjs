import test from "node:test";
import assert from "node:assert/strict";
import { rebaseChanges } from "../lib/admin/store-conflicts.ts";
test("unrelated changes survive",()=>{const base={news:[1],projects:[2]};assert.deepEqual(rebaseChanges(base,{news:[1],projects:[2,3]},[{key:"news",value:[1,4]}]),{news:[1,4],projects:[2,3]});});
test("same collection conflict rejects stale write",()=>{assert.throws(()=>rebaseChanges({news:[1]},{news:[1,2]},[{key:"news",value:[1,3]}]),/другим пользователем/);});
test("multi-key change rejects entire transaction",()=>{const latest={news:[1],events:[2,3]};assert.throws(()=>rebaseChanges({news:[1],events:[2]},latest,[{key:"news",value:[4]},{key:"events",value:[5]}]));assert.deepEqual(latest,{news:[1],events:[2,3]});});
test("create and delete preserve other content",()=>{assert.deepEqual(rebaseChanges({a:1},{a:1,b:2},[{key:"a",remove:true},{key:"c",value:3}]),{b:2,c:3});});
