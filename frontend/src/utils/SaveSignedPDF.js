// src/utils/saveSignedPDF.js
// ─────────────────────────────────────────────────────────────────────────────
// ONLY for DocumentSigner (OnlyMe flow). DO NOT use in MultiSignerDocument.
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

function typedSignatureToDataURL(text, fontFamily, color = "#000000", width = 300, height = 80) {
  const canvas = document.createElement("canvas");
  canvas.width  = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = color;
  ctx.font = `36px ${fontFamily || "serif"}`;
  ctx.textBaseline = "middle";
  ctx.fillText(text, 10, height / 2);
  return canvas.toDataURL("image/png");
}

// Given cumulative pixel offsets of each rendered page, resolve which page
// a field belongs to and its local Y within that page.
function resolvePageAndY(fieldY, pageHeightsPx) {
  let cumulative = 0;
  const GAP = 16; // mb-4 = 16px gap between pages in DocumentSigner viewer
  for (let i = 0; i < pageHeightsPx.length; i++) {
    const pageBottom = cumulative + pageHeightsPx[i];
    if (fieldY < pageBottom + GAP) {
      return { pageIndex: i, localY: fieldY - cumulative };
    }
    cumulative += pageHeightsPx[i] + GAP;
  }
  const last = pageHeightsPx.length - 1;
  return { pageIndex: last, localY: fieldY - pageHeightsPx.reduce((a, b) => a + b, 0) };
}

/**
 * Generates a unique filename with timestamp to avoid conflicts
 * @param {string} originalFileName - Original PDF filename
 * @returns {string} Unique filename with timestamp
 */
function generateUniqueFileName(originalFileName) {
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2, 9);
  const nameWithoutExt = originalFileName.replace(/\.[^.]+$/, "");
  return `signed_${timestamp}_${randomId}_${nameWithoutExt}.pdf`;
}

/**
 * Attempts to delete an existing file from Supabase storage
 * Gracefully handles errors if file doesn't exist
 */
async function deleteExistingFile(storagePath) {
  try {
    const { error } = await supabase.storage
      .from("documents")
      .remove([storagePath]);
    
    if (error) {
      // File doesn't exist or other error - this is okay, we'll just proceed
      console.log(`[saveSignedPDF] Could not delete existing file at ${storagePath}:`, error.message);
    } else {
      console.log(`[saveSignedPDF] Deleted existing file at ${storagePath}`);
    }
  } catch (err) {
    console.warn(`[saveSignedPDF] Error attempting to delete file:`, err);
  }
}

// ─── Main export ──────────────────────────────────────────────────────────────
export async function saveSignedPDF({
  pdfUrl,
  fields,
  signatureData,
  initialsData,
  stampData,
  fullName,
  documentId,
  userId,
  originalFileName = "document.pdf",
  saveFileName,
  pageHeightsPx = [],
  pageWidthPx   = 612,
}) {
  // 1. Load PDF
  const existingPdfBytes = await fetch(pdfUrl).then(res => res.arrayBuffer());
  const pdfDoc = await PDFDocument.load(existingPdfBytes);
  const pages  = pdfDoc.getPages();

  // 2. Scale ratio: screen pixels → PDF points
  const pdfPointW  = pages[0].getWidth();
  const scaleRatio = pdfPointW / pageWidthPx;

  // 3. Embed each field on the correct page
  for (const field of fields) {
    try {
      let pageIndex = 0;
      let localY    = field.y;

      if (pageHeightsPx.length > 0) {
        const resolved = resolvePageAndY(field.y, pageHeightsPx);
        pageIndex = Math.min(resolved.pageIndex, pages.length - 1);
        localY    = resolved.localY;
      }

      const page  = pages[pageIndex];
      const pageH = page.getHeight();

      const pdfX = field.x * scaleRatio;
      const pdfY = pageH - (localY * scaleRatio) - (50 * scaleRatio);

      // ── Signature ──
      if (field.type === "signature" && signatureData) {
        let dataUrl = signatureData.type === "typed"
          ? typedSignatureToDataURL(signatureData.fullName, signatureData.fontFamily, signatureData.color)
          : signatureData.data;
        if (!dataUrl) continue;
        const img = await pdfDoc.embedPng(dataURLtoBytes(dataUrl));
        page.drawImage(img, { x: pdfX, y: pdfY, width: 160 * scaleRatio, height: 50 * scaleRatio });
      }

      // ── Initials ──
      else if (field.type === "initials") {
        const text = field.customValue ?? initialsData?.initials ?? "";
        if (!text && !initialsData?.data) continue;
        let dataUrl;
        if (initialsData?.type === "typed") {
          dataUrl = typedSignatureToDataURL(text || initialsData.initials, initialsData.fontFamily, initialsData.color, 120, 60);
        } else if (initialsData?.data) {
          dataUrl = initialsData.data;
        } else {
          page.drawText(text, { x: pdfX, y: pdfY + 10, size: 14 * scaleRatio, color: rgb(0, 0, 0) });
          continue;
        }
        const img = await pdfDoc.embedPng(dataURLtoBytes(dataUrl));
        page.drawImage(img, { x: pdfX, y: pdfY, width: 80 * scaleRatio, height: 40 * scaleRatio });
      }

      // ── Name ──
      else if (field.type === "name") {
        const nameText = field.customValue ?? fullName ?? "";
        if (nameText) page.drawText(nameText, { x: pdfX, y: pdfY + 10, size: 12 * scaleRatio, color: rgb(0, 0, 0) });
      }

      // ── Date ──
      else if (field.type === "date") {
        const dateText = field.customValue ?? new Date().toLocaleDateString();
        page.drawText(dateText, { x: pdfX, y: pdfY + 10, size: 12 * scaleRatio, color: rgb(0, 0, 0) });
      }

      // ── Text ──
      else if (field.type === "text") {
        const textVal = field.customValue || field.value || "";
        if (textVal) page.drawText(textVal, { x: pdfX, y: pdfY + 10, size: 12 * scaleRatio, color: rgb(0, 0, 0) });
      }

      // ── Company Stamp ──
      else if (field.type === "companyStamp" && stampData) {
        const bytes = dataURLtoBytes(stampData);
        const img   = bytes[0] === 137
          ? await pdfDoc.embedPng(bytes)
          : await pdfDoc.embedJpg(bytes);
        page.drawImage(img, { x: pdfX, y: pdfY, width: 80 * scaleRatio, height: 80 * scaleRatio });
      }

    } catch (err) {
      console.warn(`[saveSignedPDF] Failed to embed field "${field.type}":`, err);
    }
  }

  // 4. Serialize
  const signedPdfBytes = await pdfDoc.save();
  const blob           = new Blob([signedPdfBytes], { type: "application/pdf" });
  const previewUrl     = URL.createObjectURL(blob);

  // 5. Upload to Supabase with collision handling
  // Use provided filename OR generate unique one to prevent collisions
  const finalName   = saveFileName || generateUniqueFileName(originalFileName);
  const storagePath = `${userId || "anonymous"}/${finalName}`;

  // OPTION A: Try with upsert disabled first, then fallback to delete + retry
  let uploadError = null;
  try {
    const { error } = await supabase.storage
      .from("documents")
      .upload(storagePath, signedPdfBytes, { 
        contentType: "application/pdf", 
        upsert: false 
      });
    
    if (error && error.message?.includes("already exists")) {
      // File exists - delete it and retry
      console.warn(`[saveSignedPDF] File already exists, attempting to overwrite...`);
      await deleteExistingFile(storagePath);
      
      const { error: retryError } = await supabase.storage
        .from("documents")
        .upload(storagePath, signedPdfBytes, { 
          contentType: "application/pdf", 
          upsert: true // Now use upsert on retry
        });
      
      uploadError = retryError;
    } else {
      uploadError = error;
    }
  } catch (err) {
    uploadError = err;
  }

  if (uploadError) {
    console.error("[saveSignedPDF] Upload error:", uploadError.message || uploadError);
  }

  // 6. Get signed URL (works on private buckets)
  let signedUrl = null;
  if (!uploadError) {
    try {
      const { data: urlData } = await supabase.storage
        .from("documents")
        .createSignedUrl(storagePath, 60 * 60 * 24 * 7); // 7 days
      signedUrl = urlData?.signedUrl || null;
    } catch (err) {
      console.warn("[saveSignedPDF] Failed to create signed URL:", err);
    }
  }

  // 7. Update or insert DB record
  try {
    if (documentId) {
      await supabase.from("documents")
        .update({ 
          signed_url: signedUrl, 
          signature_status: "signed", 
          file_name: finalName, 
          file_path: storagePath 
        })
        .eq("id", documentId);
    } else if (userId) {
      await supabase.from("documents").insert({
        user_id:userId,
        file_name:finalName,
        file_path:storagePath,
        signed_url:signedUrl,
        file_size:signedPdfBytes.byteLength,
        signature_status: "signed",
      });
    }
  } catch (dbErr) {
    console.error("[saveSignedPDF] Database update error:", dbErr);
  }

  return { signedPdfBytes, signedUrl, previewUrl, finalName };
}