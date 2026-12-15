import { prettyComplexity } from "@/lib/complexity";
import { cn } from "cn";

/** Site-wide Big-O / complexity display with math-friendly type. */
export function ComplexityText({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  const pretty = prettyComplexity(value);
  return (
    <span className={cn("complexityText", className)} title={value !== pretty ? value : undefined}>
      {pretty}
    </span>
  );
}
