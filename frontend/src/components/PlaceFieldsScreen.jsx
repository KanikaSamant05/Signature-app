// src/components/PlaceFieldsScreen.jsx
import { useState, useEffect, useRef } from "react";
import { supabase } from "../supabaseClient";
import { Document, Page } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

const ChevronIcon = ({ dir }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
    <path d={dir === "left" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function PlaceFieldsScreen({ signers, document, onNext, onBack }) {
  const [fileUrl, setFileUrl] = useState(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [fields, setFields] = useState([]);
  const [activeSigner, setActiveSigner] = useState(0);
  const [selectedField, setSelectedField] = useState(null);
  const pdfRef = useRef(null);

  // Load PDF
  useEffect(() => {
    if (document?.file_path) {
      supabase.storage
        .from("documents")
        .createSignedUrl(document.file_path, 3600)
        .then(({ data }) => {
          if (data?.signedUrl) setFileUrl(data.signedUrl);
        });
    }
  }, [document]);

  const addField = (type) => {
    const newField = {
      id: `field_${Date.now()}`,
      type,
      x: 100,
      y: 100 + fields.filter(f => f.signerIndex === activeSigner).length * 70,
      width: 200,
      height: 50,
      signerIndex: activeSigner,
      page: pageIndex,
    };
    setFields([...fields, newField]);
  };

  const updateField = (id, x, y) => {
    setFields(fields.map(f => f.id === id ? { ...f, x, y } : f));
  };

  const removeField = (id) => {
    setFields(fields.filter(f => f.id !== id));
  };

  const handleNext = () => {
    if (fields.length === 0) {
      alert("Please add at least one field to the PDF");
      return;
    }
    onNext(fields);
  };

  const currentPageFields = fields.filter(f => f.page === pageIndex);
  const getSignerColor = (idx) => {
    const colors = [
      { bg: "bg-blue-500", text: "text-blue-600" },
      { bg: "bg-red-500", text: "text-red-600" },
      { bg: "bg-green-500", text: "text-green-600" },
      { bg: "bg-purple-500", text: "text-purple-600" },
      { bg: "bg-yellow-500", text: "text-yellow-600" },
    ];
    return colors[idx % colors.length];
  };

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Top Bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-4">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-gray-600 hover:text-gray-900 text-sm font-medium"
        >
          ← Back
        </button>
        
        <div className="flex-1 text-center">
          <h1 className="text-sm font-semibold text-gray-900">{document.file_name}</h1>
        </div>

        <button
          onClick={handleNext}
          className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold transition-colors"
        >
          Next: Review →
        </button>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* PDF Viewer */}
        <div className="flex-1 overflow-auto bg-gray-300 flex items-start justify-center p-8">
          {fileUrl ? (
            <div className="relative bg-white shadow-lg">
              <Document
                file={fileUrl}
                onLoadSuccess={({ numPages }) => setPageCount(numPages)}
              >
                <Page 
                  pageNumber={pageIndex + 1} 
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                />
              </Document>

              {/* Fields Overlay */}
              <div className="absolute inset-0">
                {currentPageFields.map(field => (
                  <DraggableField
                    key={field.id}
                    field={field}
                    signer={signers[field.signerIndex]}
                    isSelected={selectedField === field.id}
                    onSelect={() => setSelectedField(field.id)}
                    onMove={updateField}
                    onRemove={removeField}
                    signerColor={getSignerColor(field.signerIndex)}
                  />
                ))}
              </div>

              {/* Page Navigation */}
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white/95 backdrop-blur px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg">
                <button
                  onClick={() => setPageIndex(Math.max(0, pageIndex - 1))}
                  disabled={pageIndex === 0}
                  className="p-1 hover:bg-gray-100 disabled:opacity-30 rounded transition-colors"
                >
                  <ChevronIcon dir="left" />
                </button>
                <span className="text-sm font-medium text-gray-700 min-w-[60px] text-center">
                  {pageIndex + 1} / {pageCount}
                </span>
                <button
                  onClick={() => setPageIndex(Math.min(pageCount - 1, pageIndex + 1))}
                  disabled={pageIndex === pageCount - 1}
                  className="p-1 hover:bg-gray-100 disabled:opacity-30 rounded transition-colors"
                >
                  <ChevronIcon dir="right" />
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-3"></div>
              <p className="text-gray-500">Loading PDF...</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="w-80 bg-white border-l border-gray-200 flex flex-col overflow-hidden">
          {/* Signer Selection */}
          <div className="px-6 py-4 border-b border-gray-200">
            <p className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-3">Select Signer</p>
            <div className="space-y-2">
              {signers.map((signer, idx) => {
                const color = getSignerColor(idx);
                return (
                  <button
                    key={idx}
                    onClick={() => setActiveSigner(idx)}
                    className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                      activeSigner === idx
                        ? `${color.bg} text-white shadow-md`
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {signer.name}
                    <span className="text-xs opacity-75 block mt-0.5">{signer.email}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Field Types */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            <p className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-3">Add Fields</p>
            <div className="space-y-2 mb-6">
              <button
                onClick={() => addField("signature")}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:border-red-500 hover:bg-red-50 transition-all"
              >
                ✏️ Signature
              </button>
              <button
                onClick={() => addField("initials")}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:border-blue-500 hover:bg-blue-50 transition-all"
              >
                ℑ Initials
              </button>
              <button
                onClick={() => addField("date")}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:border-green-500 hover:bg-green-50 transition-all"
              >
                📅 Date
              </button>
              <button
                onClick={() => addField("text")}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:border-purple-500 hover:bg-purple-50 transition-all"
              >
                📝 Text
              </button>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3">
              <p className="text-xs text-blue-900">
                <span className="font-semibold">💡 Tip:</span> Click a field button, then drag on the PDF to place it.
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
            <p className="text-xs text-gray-600">
              <span className="font-semibold">{fields.length}</span> field{fields.length !== 1 ? "s" : ""} added • 
              <span className="font-semibold ml-1">{currentPageFields.length}</span> on this page
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Draggable Field Component
function DraggableField({ field, signer, isSelected, onSelect, onMove, onRemove, signerColor }) {
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const getFieldLabel = () => {
    switch (field.type) {
      case "signature":
        return "✏️ Sig";
      case "initials":
        return "ℑ Init";
      case "date":
        return "📅 Date";
      case "text":
        return "📝 Text";
      default:
        return field.type;
    }
  };

  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
    const rect = e.currentTarget.getBoundingClientRect();
    const parentRect = e.currentTarget.parentElement.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const parentRect = e.currentTarget.parentElement.getBoundingClientRect();
    const newX = e.clientX - parentRect.left - dragOffset.x;
    const newY = e.clientY - parentRect.top - dragOffset.y;
    onMove(field.id, Math.max(0, newX), Math.max(0, newY));
  };

  return (
    <div
      style={{
        position: "absolute",
        left: field.x,
        top: field.y,
        width: field.width,
        height: field.height,
        cursor: isDragging ? "grabbing" : "grab",
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={() => setIsDragging(false)}
      onMouseLeave={() => setIsDragging(false)}
      onClick={() => onSelect()}
      className={`rounded-lg border-2 flex items-center justify-center transition-all group ${
        isSelected
          ? `${signerColor.bg} border-opacity-100 bg-opacity-20 shadow-lg`
          : "bg-red-50 border-red-300 bg-opacity-50 hover:bg-opacity-70"
      }`}
    >
      <div className="text-center pointer-events-none select-none">
        <p className="text-xs font-bold text-gray-700">{getFieldLabel()}</p>
        <p className="text-[10px] text-gray-600 truncate">{signer.name}</p>
      </div>
      
      {isSelected && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove(field.id);
          }}
          className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
        >
          ✕
        </button>
      )}
    </div>
  );
}