/**
 * Pix "copia e cola" estático (BR Code / EMV QRCPS-MPM do Banco Central).
 * Gerado no próprio totem: funciona sem internet e sem valor fixo.
 */
export type PixPayloadInput = {
  key: string;
  receiverName: string;
  receiverCity: string;
  description?: string | null;
  txid?: string;
};

const PIX_GUI = "br.gov.bcb.pix";
const MAX_DESCRIPTION = 40;

function field(id: string, value: string): string {
  return `${id}${value.length.toString().padStart(2, "0")}${value}`;
}

/** Remove acentos e caracteres fora do conjunto aceito pelos bancos. */
function sanitize(value: string, maxLength: number): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 .,@\-/]/g, "")
    .trim()
    .slice(0, maxLength);
}

/** CRC16-CCITT (polinômio 0x1021, inicial 0xFFFF), exigido no campo 63. */
export function crc16(payload: string): string {
  let crc = 0xffff;
  for (let index = 0; index < payload.length; index++) {
    crc ^= payload.charCodeAt(index) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function buildPixPayload({ key, receiverName, receiverCity, description, txid = "***" }: PixPayloadInput): string {
  const accountInfo =
    field("00", PIX_GUI) +
    field("01", key.trim()) +
    (description ? field("02", sanitize(description, MAX_DESCRIPTION)) : "");

  const body =
    field("00", "01") +
    field("26", accountInfo) +
    field("52", "0000") +
    field("53", "986") +
    field("58", "BR") +
    field("59", sanitize(receiverName, 25)) +
    field("60", sanitize(receiverCity, 15)) +
    field("62", field("05", txid)) +
    "6304";

  return body + crc16(body);
}
