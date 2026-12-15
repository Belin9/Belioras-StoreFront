/* Email Status */

/** Chip labels and tones for an outbox email's status. "Sent" means ZeptoMail accepted it. */
export const EMAIL_STATUS = {
  queued: { label: "Waiting", tone: "pending" },
  sending: { label: "Sending", tone: "progress" },
  sent: { label: "Sent", tone: "positive" },
  failed: { label: "Failed", tone: "negative" },
};
