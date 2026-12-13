import { session } from "@/lib/session";
import { Workspace, SignIn } from "@/components/workspace";

export default async function Template({ children }: { children: React.ReactNode }) {
  const { mode, data } = await session();
  if (!data) return <SignIn configured={mode === "guest"} />;
  return <Workspace problems={data.problems} demo={mode === "demo"}>{children}</Workspace>;
}
