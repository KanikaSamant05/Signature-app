// src/utils/sendMultipleSignerRequests.js
import { supabase } from "../supabaseClient";

export async function sendMultipleSignerRequests(signers, fields, document, senderName) {
  try {
    const expiresIn = 15 * 24 * 60 * 60; // 15 days in seconds

    // 1. Create signature request in database
    const { data: requestRecord, error: dbError } = await supabase
      .from("signature_requests")
      .insert({
        document_name: document.file_name,
        document_path: document.file_path,
        sender_name: senderName,
        receivers: signers.map((s) => ({ name: s.name, email: s.email })),
        fields: fields,
        signer_statuses: {},
        status: "pending",
        expires_at: new Date(Date.now() + expiresIn * 1000).toISOString(),
      })
      .select()
      .single();

    if (dbError) {
      console.error("Database error:", dbError);
      return { success: false, error: `Database error: ${dbError.message}` };
    }

    if (!requestRecord?.id) {
      return { success: false, error: "Failed to create signature request" };
    }

    const requestId = requestRecord.id;
    console.log("Created signature request:", requestId);

    // 2. Try to send emails (optional - won't block if fails)
    try {
      const appBaseUrl = import.meta.env.VITE_APP_URL || window.location.origin;

      const emailPayload = {
        receivers: signers.map((s) => ({
          name: s.name,
          email: s.email,
          signUrl: `${appBaseUrl}/sign/${requestId}?email=${encodeURIComponent(s.email)}`,
        })),
        documentName: document.file_name,
        senderName,
        requestId,
        expiryDays: 15,
      };

      console.log("Sending emails...");
      
      const { error: fnError } = await supabase.functions.invoke("send-signature-email", {
        body: emailPayload,
      });

      if (fnError) {
        console.warn("⚠️ Email sending failed (but request was created):", fnError);
      } else {
        console.log("✓ Emails sent successfully");
      }
    } catch (emailErr) {
      console.warn("⚠️ Email sending skipped:", emailErr.message);
    }

    return { success: true, requestId };
  } catch (err) {
    console.error("Unexpected error:", err);
    return { success: false, error: err.message || "Unexpected error" };
  }
}