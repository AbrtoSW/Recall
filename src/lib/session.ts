import { cache } from "react";
import { connection } from "next/server";
import { access } from "./auth";
import { dashboard } from "@/db";

export const session = cache(async () => {
  await connection();
  const mode = await access();
  if (mode !== "demo" && mode !== "owner") return { mode, data: null };
  return { mode, data: await dashboard() };
});
