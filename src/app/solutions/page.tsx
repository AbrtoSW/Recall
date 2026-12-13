import { Library } from "@/components/library";
import { session } from "@/lib/session";

export default async function Solutions() {
  const { data } = await session();
  return data && <Library problems={data.problems} />;
}
