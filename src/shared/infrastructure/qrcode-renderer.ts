import QRCode from "qrcode";

import type { QrRenderer } from "@/shared/kernel/qr";

export class QrCodeSvgRenderer implements QrRenderer {
  toSvg(text: string): Promise<string> {
    return QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#0a1e27", light: "#ffffff" } });
  }
}
