// src/components/signer/PDFViewer.jsx
import { useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

/**
 * Renders a multi-page PDF from a URL or File object.
 * Props:
 *   fileUrl   {string}  — signed URL or blob URL of the PDF
 *   children  {node}    — overlay content (draggable fields) rendered on top
 *   pageIndex {number}  — which page to show (0-based), default 0
 *   onPageCount {fn}    — called with total page count once loaded
 */
export default function PDFViewer({ fileUrl, children, pageIndex = 0, onPageCount }) {
  const canvasRef = useRef(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  // Load PDF document
  useEffect(() => {
    if (!fileUrl) return;
    setLoading(true);
    setError(null);

    pdfjs.getDocument(fileUrl).promise
      .then((doc) => {
        setPdfDoc(doc);
        onPageCount?.(doc.numPages);
        setLoading(false);
      })
      .catch((err) => {
        setError("Failed to load PDF: " + err.message);
        setLoading(false);
      });
  }, [fileUrl]);

  // Render the current page onto canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    const pageNum = pageIndex + 1;
    if (pageNum < 1 || pageNum > pdfDoc.numPages) return;

    pdfDoc.getPage(pageNum).then((page) => {
      const viewport = page.getViewport({ scale: 1.4 });
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");

      canvas.width = viewport.width;
      canvas.height = viewport.height;
      setCanvasSize({ width: viewport.width, height: viewport.height });

      page.render({ canvasContext: ctx, viewport }).promise.catch(console.error);
    });
  }, [pdfDoc, pageIndex]);

  if (!fileUrl) {
    return (
      <div className="h-full flex items-center justify-center text-gray-400 text-sm">
        No document selected
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <div className="w-8 h-8 border-2 border-red-300 border-t-red-500 rounded-full animate-spin" />
          <span className="text-sm">Loading PDF…</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center text-red-400 text-sm px-6 text-center">
        {error}
      </div>
    );
  }

  return (
    <div
      className="relative inline-block"
      style={{ width: canvasSize.width, height: canvasSize.height }}
    >
      <canvas ref={canvasRef} className="block shadow-lg" />
      {/* Overlay: draggable signature fields */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="relative w-full h-full pointer-events-auto">
          {children}
        </div>
      </div>
    </div>
  );
}