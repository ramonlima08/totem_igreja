import type { RunInContext } from "@/db/context";

import { makeGetKioskSnapshot } from "./application/get-kiosk-snapshot";
import { makeSubmitKioskForm } from "./application/submit-kiosk-form";
import { DrizzleKioskReader } from "./infrastructure/drizzle-kiosk-reader";
import { DrizzleSubmissionWriter } from "./infrastructure/drizzle-submission-writer";
import { QrCodeSvgRenderer } from "@/shared/infrastructure/qrcode-renderer";

export function composeKiosk(run: RunInContext, mediaUrl: (storageKey: string) => string) {
  const reader = new DrizzleKioskReader(run, mediaUrl);
  return {
    findTenant: (slug: string) => reader.findTenantBySlug(slug),
    getSnapshot: makeGetKioskSnapshot({ reader, qr: new QrCodeSvgRenderer() }),
    submitForm: makeSubmitKioskForm({ reader, writer: new DrizzleSubmissionWriter(run) }),
  };
}
