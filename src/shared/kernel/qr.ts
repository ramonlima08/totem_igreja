/** Desenha um QR Code (SVG) para um texto: link, "copia e cola" do Pix etc. */
export interface QrRenderer {
  toSvg(text: string): Promise<string>;
}
