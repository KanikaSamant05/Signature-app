import { Document, Page, pdfjs } from "react-pdf";
import { useState } from "react";
import SignatureField from "./SignatureField";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

function PDFCanvas({ fields, openSigner, pdfUrl }) {

  const [numPages, setNumPages] = useState(null);

  return (

    <div className="flex-1 overflow-auto bg-gray-200 flex justify-center">

      <div className="relative">

        <Document
          file={pdfUrl || "/sample.pdf"}
          onLoadSuccess={({ numPages }) => setNumPages(numPages)}
        >

          {Array.from(new Array(numPages), (el, index) => (

            <div key={index} className="relative mb-4">

              <Page
                pageNumber={index + 1}
                width={800}
              />

              {/* Signature Fields */}
              {fields.map((field) => (

                <SignatureField
                  key={field.id}
                  field={field}
                  openSigner={openSigner}
                />

              ))}

            </div>

          ))}

        </Document>

      </div>

    </div>

  );

}

export default PDFCanvas;