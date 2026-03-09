// src/utils/saveMultiSignedPDF.js
// ─────────────────────────────────────────────────────────────────────────────
// ONLY for MultiSignerDocument (several-people flow).
// Called when ALL signers have signed — burns everyone's signatures into
// the original PDF and uploads the final combined PDF to Supabase.
// DO NOT use in DocumentSigner or OnlyMeSign.
// ─────────────────────────────────────────────────────────────────────────────
import { PDFDocument, rgb } from "pdf-lib";
import { supabase } from "../supabaseClient";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function dataURLtoBytes(dataUrl) {
  const base64 = dataUrl.split(",")[1];
  const binary = atob(base64);
  const bytes  = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

// ─── Main export ──────────────────────────────────────────────────────────────
/**
 * @param {Object} opts
 * @param {string}  opts.documentPath    - Supabase storage path of original PDF
 * @param {string}  opts.documentName    - Original file name e.g. "contract.pdf"
 * @param {Array}   opts.fields          - All fields from signature_request (enriched with signerEmail)
 * @param {Object}  opts.signerStatuses  - { email: { signed, signatureImg, initialsImg, fieldValues } }
 * @param {Object}  opts.fieldValues     - Merged typed values { [fieldId]: value }
 * @param {string}  opts.requestId       - signature_request UUID
 * @returns {{ success: boolean, signedUrl?: string, error?: string }}
 */
export async function saveMultiSignedPDF({
  documentPath,
  documentName,
  fields,
  signerStatuses,
  fieldValues = {},
  requestId,
}) {
  try {
    // 1. Fetch the original PDF via fresh signed URL
    const { data: urlData, error: urlErr } = await supabase.storage
      .from("documents")
      .createSignedUrl(documentPath, 3600);

    if (urlErr || !urlData?.signedUrl) {
      throw new Error("Could not get URL for original document.");
    }

    // 2. Load PDF
    const pdfBytes = await fetch(urlData.signedUrl).then(r => r.arrayBuffer());
    const pdfDoc   = await PDFDocument.load(pdfBytes);
    const pages    = pdfDoc.getPages();

    // 3. Embed each field
    for (const field of fields) {
      try {
        const page  = pages[Math.min(field.page ?? 0, pages.length - 1)];
        const { width: pageW, height: pageH } = page.getSize();

        // Fields saved by SeveralPeopleSign store x/y as screen pixels
        // relative to the rendered PDF page. Scale to PDF points.
        const scaleX = pageW / (field.pageWidth  || pageW);
        const scaleY = pageH / (field.pageHeight || pageH);

        const pdfX = field.x * scaleX;
        // PDF origin is bottom-left; screen origin is top-left — flip Y
        const pdfY = pageH - (field.y + (field.height || 50)) * scaleY;
        const pdfW = (field.width  || 150) * scaleX;
        const pdfH = (field.height || 50)  * scaleY;

        const signerStatus = signerStatuses?.[field.signerEmail];
        if (!signerStatus?.signed) continue; // skip if signer never finished

        // ── Signature ──
        if (field.type === "signature" && signerStatus.signatureImg) {
          const imgBytes = dataURLtoBytes(signerStatus.signatureImg);
          const img      = await pdfDoc.embedPng(imgBytes);
          page.drawImage(img, { x: pdfX, y: pdfY, width: pdfW, height: pdfH });
        }

        // ── Initials ──
        else if (field.type === "initials" && signerStatus.initialsImg) {
          const imgBytes = dataURLtoBytes(signerStatus.initialsImg);
          const img      = await pdfDoc.embedPng(imgBytes);
          page.drawImage(img, { x: pdfX, y: pdfY, width: pdfW, height: pdfH });
        }

        // ── Text fields (name, date, text, input) ──
        else if (["name", "date", "text", "input"].includes(field.type)) {
          // Check merged fieldValues first, then per-signer fieldValues
          const text =
            fieldValues?.[field.id] ||
            signerStatus?.fieldValues?.[field.id] || "";
          if (text) {
            page.drawText(String(text), {
              x:     pdfX,
              y:     pdfY + pdfH * 0.25, // baseline padding
              size:  Math.min(Math.max(pdfH * 0.55, 8), 16),
              color: rgb(0.1, 0.1, 0.1),
            });
          }
        }

      } catch (fieldErr) {
        console.warn(`[saveMultiSignedPDF] Could not embed field "${field.type}":`, fieldErr);
      }
    }

    // 4. Serialize merged PDF
    const finalBytes = await pdfDoc.save();
    const blob       = new Blob([finalBytes], { type: "application/pdf" });

    // 5. Upload merged PDF to a separate folder
    const timestamp = Date.now();
    const baseName  = documentName.replace(/\.pdf$/i, "");
    const finalName = `${baseName}_allsigned_${timestamp}.pdf`;
    const filePath  = `multi-signed/${requestId}/${finalName}`;

    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(filePath, blob, { contentType: "application/pdf", upsert: false });

    if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

    // 6. Get a long-lived signed download URL
    const { data: signedUrlData } = await supabase.storage
      .from("documents")
      .createSignedUrl(filePath, 60 * 60 * 24 * 30); // 30 days

    const downloadUrl = signedUrlData?.signedUrl || null;

   
    if (downloadUrl) {
      await supabase
        .from("signature_requests")
        .update({
          signed_document_url:  downloadUrl,
          signed_document_path: filePath,
        })
        .eq("id", requestId);
    }

    return { success: true, signedUrl: downloadUrl };

  } catch (err) {
    console.error("[saveMultiSignedPDF] Error:", err);
    return { success: false, error: err.message || "Failed to save signed PDF." };
  }
}

