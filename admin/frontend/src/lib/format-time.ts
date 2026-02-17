/**
 * Formats an ISO 8601 date string to a human-readable date and time string.
 * @param dateString The date string (e.g., '2025-10-25T22:22:18.000Z').
 * @returns The formatted date and time string (e.g., '25/10/2025, 22:22:18') or 'N/A' if invalid.
 */
export function formatDateTime(
  dateString: string | Date | null | undefined
): string {
  if (!dateString) {
    return "N/A";
  }

  try {
    const date = new Date(dateString);

    if (isNaN(date.getTime())) {
      return "N/A"; // Handle invalid date strings
    }

    // Use toLocaleString with explicit options for DD/MM/YYYY HH:MM:SS format
    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false, // Use 24-hour format
    });
  } catch (error) {
    console.error("Error formatting date:", error);
    return "N/A";
  }
}
