import type { RunInContext } from "@/db/context";

import { makeGetKioskSnapshot } from "./application/get-kiosk-snapshot";
import { makeSubmitKioskForm } from "./application/submit-kiosk-form";
import { DrizzleKioskReader } from "./infrastructure/drizzle-kiosk-reader";
import { DrizzleSubmissionWriter } from "./infrastructure/drizzle-submission-writer";
import { QrCodeSvgRenderer } from "@/shared/infrastructure/qrcode-renderer";

export function composeKiosk(run: RunInContext) {
  const reader = new DrizzleKioskReader(run);
  return {
    findTenant: (slug: string) => reader.findTenantBySlug(slug),
    getSnapshot: makeGetKioskSnapshot({ reader, qr: new QrCodeSvgRenderer() }),
    submitForm: makeSubmitKioskForm({ reader, writer: new DrizzleSubmissionWriter(run) }),
  };
}
