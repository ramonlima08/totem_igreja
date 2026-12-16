"use client";

import { useSyncExternalStore } from "react";

import type { KioskImage } from "@/modules/kiosk/domain/snapshot";

/**
 * Até essa diferença de proporção a imagem preenche o espaço (corte pequeno nas bordas).
 * Acima disso aparece inteira, sobre o fundo — um cartaz vertical num totem horizontal
 * não perde o texto.
 */
const MAX_COVER_STRETCH = 1.25;

export type Fit = "cover" | "contain";

export const aspectOf = (image: KioskImage) => (image.width > 0 && image.height > 0 ? image.width / image.height : 16 / 9);
export const isPortraitImage = (image: KioskImage) => aspectOf(image) < 1;

/** Quanto a proporção da imagem difere da do espaço (1 = igual). */
export function stretchOf(image: KioskImage, boxAspect: number): number {
  return Math.max(aspectOf(image), boxAspect) / Math.min(aspectOf(image), boxAspect);
}

/** Preencher (cover) quando o formato da imagem é parecido com o do espaço; senão mostrar inteira. */
export function fitFor(image: KioskImage, boxAspect: number, maxStretch = MAX_COVER_STRETCH): Fit {
  return stretchOf(image, boxAspect) <= maxStretch ? "cover" : "contain";
}

function subscribe(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

/** Proporção da tela do aparelho (largura ÷ altura); null no servidor. */
export function useScreenAspect(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => window.innerWidth / window.innerHeight,
    () => null,
  );
}

/** Tela de celular: o lado menor abaixo disso (tablets e totens ficam acima). */
const COMPACT_SCREEN_PX = 640;

/** Celular? false no servidor e em tablets/totens. */
export function useCompactScreen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => Math.min(window.innerWidth, window.innerHeight) < COMPACT_SCREEN_PX,
    () => false,
  );
}

type FramedProps = {
  image: KioskImage;
  /** Proporção do espaço (largura ÷ altura). */
  aspect: number;
  /** Fundo que aparece ao redor quando a imagem é mostrada inteira (ex.: gradiente do tema). */
  backdrop: string;
  className?: string;
  /** Sobreposições (selo de data, título…). */
  children?: React.ReactNode;
};

/** Imagem num espaço de proporção fixa: preenche quando cabe, aparece inteira quando não. */
export function FramedImage({ image, aspect, backdrop, className = "", children }: FramedProps) {
  const fit = fitFor(image, aspect);
  return (
    <div className={`relative overflow-hidden ${backdrop} ${className}`} style={{ aspectRatio: aspect }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- imagem já comprimida no envio; o totem guarda no cache */}
      <img
        src={image.url}
        alt=""
        draggable={false}
        className={`absolute inset-0 size-full ${fit === "cover" ? "object-cover" : "object-contain drop-shadow-xl"}`}
      />
      {children}
    </div>
  );
}
