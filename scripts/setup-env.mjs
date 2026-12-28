import { copyFileSync, constants, chmodSync } from "node:fs";
import { fileURLToPath } from "node:url";
const envPath=fileURLToPath(new URL("../.env.local",import.meta.url));
const example=fileURLToPath(new URL("../.env.example",import.meta.url));
// Hosting environments inject their own variables. Never write/overwrite their secrets.
if(!process.env.VERCEL && !process.env.IVS_DATABASE_URL && !(process.env.IVS_SUPABASE_URL && process.env.IVS_SUPABASE_SECRET_KEY)){
  try{
    copyFileSync(example,envPath,constants.COPYFILE_EXCL);
    if(process.platform!=="win32")chmodSync(envPath,0o600);
    console.log("Создан .env.local из шаблона. Заполните IVS_DATABASE_URL или ключи Supabase, затем перезапустите сайт.");
  }catch(error){if(error.code!=="EEXIST")throw error;}
}
