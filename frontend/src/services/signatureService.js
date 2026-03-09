import { PDFDocument } from "pdf-lib";
import { supabase } from "../supabaseClient";

export const saveSignedPDF = async (pdfUrl, fields) => {

  const existingPdfBytes = await fetch(pdfUrl).then(res => res.arrayBuffer());

  const pdfDoc = await PDFDocument.load(existingPdfBytes);

  const pages = pdfDoc.getPages();
  const page = pages[0];

  fields.forEach((field) => {

    if (field.value) {

      page.drawText(field.value, {
        x: field.x,
        y: field.y,
        size: 20
      });

    }

  });

  const pdfBytes = await pdfDoc.save();

  const blob = new Blob([pdfBytes], { type: "application/pdf" });

  await supabase.storage
    .from("documents")
    .upload(`signed-${Date.now()}.pdf`, blob);

};