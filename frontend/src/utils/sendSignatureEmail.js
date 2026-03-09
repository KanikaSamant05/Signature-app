// src/utils/sendSignatureEmail.js - UPDATED
// Handles email sending failure gracefully - still shows success screen

import { supabase } from "../supabaseClient";

export async function sendSignatureEmails({ receivers, document, settings, senderName, fields = [] }) {
  try {
    const expiresIn = (settings.expiryDays || 15) * 24 * 60 * 60;

    // 1. Generate signed URL for document
    const { data: urlData, error: urlError } = await supabase.storage
      .from("documents")
      .createSignedUrl(document.file_path, expiresIn);

    if (urlError || !urlData?.signedUrl) {
      console.error("URL error:", urlError);
      return { success: false, error: "Failed to generate document link." };
    }

    console.log("Inserting to DB:", {
      document_name: document.file_name,
      document_path: document.file_path,
      receivers: receivers.map((r) => ({ name: r.name, email: r.email, role: r.role })),
      fields,
    });

    // 2. Save signature request to DB
    const { data: requestRecord, error: dbError } = await supabase
      .from("signature_requests")
      .insert({
        document_name:   document.file_name,
        document_path:   document.file_path,
        sender_name:     senderName,
        receivers:       receivers.map((r) => ({ name: r.name, email: r.email, role: r.role })),
        settings,
        fields,
        signer_statuses: {},
        status:          "pending",
        expires_at:      new Date(Date.now() + expiresIn * 1000).toISOString(),
      })
      .select()
      .single();

    console.log("DB result:", { requestRecord, dbError });

    if (dbError) {
      return { success: false, error: `DB error: ${dbError.message}` };
    }

    if (!requestRecord?.id) {
      return { success: false, error: "No record returned from DB." };
    }

    const requestId = requestRecord.id;
    console.log("Request ID:", requestId);

    // 3. Send emails (OPTIONAL - failure doesn't block success)
    let emailError = null;
    if (settings.emailNotifications !== false) {
      const appBaseUrl = import.meta.env.VITE_APP_URL || window.location.origin;

      const emailPayload = {
        receivers: receivers.map((r) => ({
          name:    r.name,
          email:   r.email,
          role:    r.role,
          signUrl: `${appBaseUrl}/sign/${requestId}?email=${encodeURIComponent(r.email)}`,
        })),
        documentName: document.file_name,
        senderName,
        requestId,
        reminderDays:     settings.reminders ? settings.reminderDays : null,
        multipleRequests: settings.multipleRequests,
        expiryDays:       settings.expiryDays || 15,
      };

      console.log("Sending email payload:", emailPayload);

      const { error: fnError } = await supabase.functions.invoke("send-signature-email", {
        body: emailPayload,
      });

      if (fnError) {
        console.error("Email fn error:", fnError);
        emailError = fnError.message;
        // ⚠️ EMAIL FAILED BUT WE CONTINUE - don't return error here
        console.warn("⚠️ Email sending failed, but continuing with success...");
      }
    }

    // 4. RETURN SUCCESS even if email failed
    // The signature request was created in DB, which is the important part
    return {
      success: true,
      requestId,
      emailError: emailError ? "Emails could not be sent. Signers should check spam folder or contact support." : null,
    };

  } catch (err) {
    console.error("Unexpected error:", err);
    return { success: false, error: err.message || "Unexpected error." };
  }
}