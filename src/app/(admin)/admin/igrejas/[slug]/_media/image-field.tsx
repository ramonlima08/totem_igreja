"use client";

import { ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { useId, useRef, useState, useTransition } from "react";

import { IMAGE_LIMITS } from "@/modules/media/domain/media";

import { uploadImageAction } from "./actions";
import { shrinkImage } from "./shrink-image";

export type ImageValue = { id: string; url: string } | null;

type Props = {
  slug: string;
  label: string;
  value: ImageValue;
  onChange: (value: ImageValue) => void;
  /** Formato da prévia: foto de pessoa (redonda) ou capa (retangular). */
  shape?: "circle" | "wide";
  /** Orientação sobre o formato ideal; o padrão só fala dos tipos aceitos. */
  hint?: string;
  /** Mostra "(opcional)" ao lado do rótulo. */
  optional?: boolean;
  disabled?: boolean;
};

const DEFAULT_HINT = "JPG, PNG ou WebP. A foto é reduzida automaticamente para o totem.";

const MEGABYTE = 1024 * 1024;

/** Escolher, enviar, trocar e remover uma imagem. O envio acontece na hora; o formulário salva só o id. */
export function ImageField({ slug, label, value, onChange, shape = "wide", hint = DEFAULT_HINT, optional = true, disabled }: Props) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function upload(file: File) {
    setError(null);
    startTransition(async () => {
      const shrunk = await shrinkImage(file);
      if (shrunk.size > IMAGE_LIMITS.maxUploadBytes) {
        setError(`A imagem pode ter no máximo ${IMAGE_LIMITS.maxUploadBytes / MEGABYTE} MB.`);
        return;
      }
      const data = new FormData();
      data.set("file", shrunk);
      const result = await uploadImageAction(slug, data);
      if (result.ok) onChange(result.image);
      else setError(result.message);
    });
  }

  // Capa: mostra a imagem inteira (horizontal ou vertical), como ela chega ao totem.
  const preview = shape === "circle" ? "size-24 rounded-full" : "aspect-video w-full max-w-sm rounded-xl bg-brand-950";
  const fit = shape === "circle" ? "object-cover" : "object-contain";
  const busy = pending || disabled;

  return (
    <div className="space-y-2 text-sm font-semibold text-brand-900">
      <label htmlFor={inputId}>
        {label} {optional ? <span className="font-normal text-muted">(opcional)</span> : null}
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <div className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-brand-50 text-brand-400 ring-1 ring-brand-100 ${preview}`}>
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- imagem já comprimida no envio; dispensa a otimização da hospedagem
            <img src={value.url} alt="" className={`size-full ${fit}`} />
          ) : (
            <ImagePlus className="size-8" aria-hidden="true" />
          )}
          {pending ? (
            <span className="absolute inset-0 flex items-center justify-center bg-white/70">
              <LoaderCircle className="size-6 animate-spin text-brand-600" aria-hidden="true" />
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-50 px-4 font-semibold text-brand-700 hover:bg-brand-100 disabled:opacity-60"
          >
            <ImagePlus className="size-4" aria-hidden="true" />
            {pending ? "Enviando…" : value ? "Trocar imagem" : "Escolher imagem"}
          </button>
          {value ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onChange(null)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              <Trash2 className="size-4" aria-hidden="true" /> Remover
            </button>
          ) : null}
        </div>
      </div>
      <input
        ref={input}
        id={inputId}
        type="file"
        accept="image/*"
        className="sr-only"
        disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) upload(file);
        }}
      />
      <p className="font-normal text-muted">{hint}</p>
      {error ? (
        <p role="alert" className="font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
