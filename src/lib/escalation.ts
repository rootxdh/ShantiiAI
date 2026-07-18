import type { RedFlagSeverity } from "@prisma/client";
import { getDictionary, type Lang } from "@/i18n/dictionaries";

export type EscalationPayload = {
  severity: RedFlagSeverity;
  name: string;
  message: string;
};

export function escalationPayload(
  rule: { name: string; message: string; severity: RedFlagSeverity },
  lang: Lang
): EscalationPayload {
  const t = getDictionary(lang).escalation;
  const prefix =
    rule.severity === "BLOCK_ADVICE"
      ? t.blockPrefix
      : rule.severity === "URGENT"
        ? t.urgentPrefix
        : t.seeDoctorPrefix;
  return {
    severity: rule.severity,
    name: rule.name,
    message: `${prefix}\n\n${rule.message}\n\n${
      rule.severity === "SEE_DOCTOR" ? `${t.seeDoctorSuffix}\n\n` : ""
    }${t.disclaimer}`,
  };
}
