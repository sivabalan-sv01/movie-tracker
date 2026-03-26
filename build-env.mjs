import { writeFile } from "node:fs/promises";

const env = {
  SUPABASE_URL: process.env.SUPABASE_URL ?? "",
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY ?? "",
};

const content = `export const ENV = ${JSON.stringify(env, null, 2)};\n`;

await writeFile(new URL("./js/env.js", import.meta.url), content, "utf8");
console.log("Generated js/env.js from environment variables.");
