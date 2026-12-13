import { session } from "@/lib/session";
import { Today } from "@/components/today";

export default async function Home() {
  const { data } = await session();
  return data && <Today data={data} />;
}
