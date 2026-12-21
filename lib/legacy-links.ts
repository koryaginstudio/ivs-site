// The official domain stays the same, but its previous page and upload paths do not.
export function isLegacyLink(value: unknown): boolean {
  if(typeof value !== "string") return false;
  try {
    const url=new URL(value.startsWith("//") ? "https:"+value : value);
    return /^(https?:)$/.test(url.protocol) && /^(www\.)?ivs-corp\.ru$/i.test(url.hostname);
  }catch{return false;}
}
