import { useEffect, useState } from "react";

type ConsultationEligibility = {
  firmId: string;
  allowed: boolean;
};

export async function checkVerifiedConsultationAccess(
  firmId: string,
  signal?: AbortSignal
): Promise<boolean> {
  if (!firmId.trim() || firmId.length > 250) {
    return false;
  }

  try {
    const params = new URLSearchParams({
      action: "eligible-firms",
      practiceArea: "General Legal Inquiry",
      firmId,
    });

    const response = await fetch(
      "/api/send-lead?" + params.toString(),
      {
        method: "GET",
        cache: "no-store",
        signal,
      }
    );

    if (!response.ok) return false;

    const result = await response.json();

    if (
      result?.success !== true ||
      !Array.isArray(result.firms)
    ) {
      return false;
    }

    return result.firms.some(
      (firm: { id?: unknown; tier?: unknown }) =>
        firm?.id === firmId &&
        ["expert", "silver", "gold"].includes(
          String(firm.tier)
        )
    );
  } catch {
    return false;
  }
}

export function useVerifiedConsultationAccess(
  firmId?: string | null,
  enabled = true
): boolean {
  const [eligibility, setEligibility] =
    useState<ConsultationEligibility | null>(null);

  useEffect(() => {
    setEligibility(null);

    if (!enabled || !firmId) return;

    const controller = new AbortController();
    const requestedFirmId = firmId;

    void checkVerifiedConsultationAccess(
      requestedFirmId,
      controller.signal
    ).then((allowed) => {
      if (!controller.signal.aborted) {
        setEligibility({
          firmId: requestedFirmId,
          allowed,
        });
      }
    });

    return () => controller.abort();
  }, [firmId, enabled]);

  return Boolean(
    enabled &&
    firmId &&
    eligibility?.firmId === firmId &&
    eligibility.allowed
  );
}