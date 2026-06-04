import { cn } from "@/lib/utils";

export function Avatar({
  iniciais,
  cor,
  size = 40,
  className,
}: {
  iniciais: string;
  cor: string;
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-full font-semibold text-white shrink-0",
        className,
      )}
      style={{
        backgroundColor: cor,
        width: size,
        height: size,
        fontSize: size * 0.4,
      }}
    >
      {iniciais}
    </div>
  );
}
