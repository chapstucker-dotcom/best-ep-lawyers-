export function pendingFirmEmailMatches(
  pendingEmail: unknown,
  authenticatedEmail: unknown
): boolean {
  if (
    typeof pendingEmail !== "string" ||
    typeof authenticatedEmail !== "string"
  ) {
    return false;
  }

  const pending = pendingEmail.trim().toLowerCase();
  const authenticated = authenticatedEmail.trim().toLowerCase();

  return Boolean(
    pending &&
    authenticated &&
    pending === authenticated
  );
}
