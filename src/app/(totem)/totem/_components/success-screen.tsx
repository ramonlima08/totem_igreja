"use client";

import { Check } from "lucide-react";
import { useEffect } from "react";

const RETURN_MS = 9000;

export function SuccessScreen({ screen, onDone }: { screen: { title: string; message: string }; onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, RETURN_MS);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <button
      type="button"
      onClick={onDone}
      className="flex h-full w-full flex-col items-center justify-center gap-8 bg-linear-to-br from-brand-900 via-brand-700 to-brand-500 p-10 text-center text-white"
    >
      <span className="flex size-36 animate-pop items-center justify-center rounded-full bg-white shadow-2xl">
        <Check className="size-20 text-brand-500" strokeWidth={3} aria-hidden="true" />
      </span>
      <h1 className="max-w-3xl animate-rise text-5xl font-extrabold [animation-delay:150ms]">{screen.title}</h1>
      <p className="max-w-2xl animate-rise text-2xl text-white/85 [animation-delay:250ms]">{screen.message}</p>
      <span className="mt-4 animate-rise rounded-full bg-white/15 px-8 py-4 text-xl font-bold [animation-delay:350ms]">Voltar ao início</span>
    </button>
  );
}
