import { Sparkles } from "lucide-react";

export function Empty({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-[1.75rem] bg-white p-16 text-center text-xl text-muted">
      <Sparkles className="size-12 text-accent-500" aria-hidden="true" />
      {message}
    </div>
  );
}
