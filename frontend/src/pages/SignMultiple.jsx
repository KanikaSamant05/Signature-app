import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { Document, Page } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import useBlockBackNavigation from "../hooks/blockBackNavigation";

/* ─── Constants ───────────────────────────────────────────────────────────── */

const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600&family=Great+Vibes&family=Pacifico&family=Satisfy&family=Sacramento&family=Pinyon+Script&family=Playfair+Display:ital@1&family=Courier+Prime&display=swap";

const FONT_OPTIONS = [
  { label: "Dancing Script",   value: "'Dancing Script', cursive" },
  { label: "Great Vibes",      value: "'Great Vibes', cursive" },
  { label: "Satisfy",          value: "'Satisfy', cursive" },
  { label: "Sacramento",       value: "'Sacramento', cursive" },
  { label: "Pinyon Script",    value: "'Pinyon Script', cursive" },
  { label: "Pacifico",         value: "'Pacifico', cursive" },
  { label: "Playfair Display", value: "'Playfair Display', serif" },
  { label: "Courier Prime",    value: "'Courier Prime', monospace" },
];

const SIGNER_ACCENTS = [
  { dot: "#3b82f6", border: "#bfdbfe", light: "#eff6ff", text: "#1d4ed8" },
  { dot: "#ef4444", border: "#fecaca", light: "#fef2f2", text: "#b91c1c" },
  { dot: "#10b981", border: "#a7f3d0", light: "#ecfdf5", text: "#065f46" },
  { dot: "#8b5cf6", border: "#ddd6fe", light: "#f5f3ff", text: "#6d28d9" },
  { dot: "#f59e0b", border: "#fde68a", light: "#fffbeb", text: "#b45309" },
];

let fieldIdCounter = 0;
const makeFieldId = () => `field_${++fieldIdCounter}_${Date.now()}`;

/* ─── Icons ───────────────────────────────────────────────────────────────── */

const ChevronIcon = ({ dir = "left" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
    <path
      d={dir === "left" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"}
      strokeLinecap="round" strokeLinejoin="round"
    />
  </svg>
);

/* ─── AddSignersStep ──────────────────────────────────────────────────────── */

function AddSignersStep({ document, onNext, onCancel }) {
  const [receivers, setReceivers] = useState([{ id: 1, name: "", email: "" }]);
  const [error, setError] = useState("");
  const [nextId, setNextId] = useState(2);

  const addReceiver = () => {
    setReceivers(p => [...p, { id: nextId, name: "", email: "" }]);
    setNextId(p => p + 1);
  };
  const removeReceiver = (id) => {
    if (receivers.length > 1) setReceivers(p => p.filter(r => r.id !== id));
  };
  const updateReceiver = (id, field, value) =>
    setReceivers(p => p.map(r => (r.id === id ? { ...r, [field]: value } : r)));

  const handleNext = () => {
    setError("");
    if (receivers.some(r => !r.name.trim())) return setError("All signers must have a name");
    if (receivers.some(r => !r.email.trim())) return setError("All signers must have an email");
    if (receivers.some(r => !r.email.includes("@"))) return setError("Please enter valid email addresses");
    // Normalise emails to lowercase before proceeding
    onNext(receivers.map(({ name, email }) => ({ name, email: email.toLowerCase().trim() })));
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-8 py-6 border-b border-gray-100">
          <h2 className="text-2xl font-bold text-gray-900">Add Signers</h2>
          <p className="text-sm text-gray-400 mt-1">{document.file_name}</p>
        </div>
        <div className="flex-1 overflow-y-auto px-8 py-6 space-y-3">
          {receivers.map((receiver, idx) => (
            <div key={receiver.id} className="flex gap-3 items-end">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">
                  Signer {idx + 1} Name
                </label>
                <input
                  type="text"
                  value={receiver.name}
                  onChange={e => updateReceiver(receiver.id, "name", e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 transition-all"
                  placeholder="Full name"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">
                  Email Address
                </label>
                <input
                  type="email"
                  value={receiver.email}
                  onChange={e => updateReceiver(receiver.id, "email", e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 transition-all"
                  placeholder="email@example.com"
                />
              </div>
              {receivers.length > 1 && (
                <button
                  onClick={() => removeReceiver(receiver.id)}
                  className="mb-0.5 w-9 h-9 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors flex items-center justify-center"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          {error && (
            <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
              {error}
            </div>
          )}
        </div>
        <div className="px-8 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
          <button
            onClick={addReceiver}
            className="px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-xl hover:bg-white transition-colors"
          >
            + Add Another Signer
          </button>
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="px-6 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-xl hover:bg-white transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleNext}
              className="px-6 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-sm"
            >
              Next: Add Fields →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── FieldEditPopover ────────────────────────────────────────────────────── */

function FieldEditPopover({ field, accent, onValueChange, onFontChange, onRemove, onClose }) {
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const isSigned = field.type === "signature" || field.type === "initials";

  const placeholder =
    field.type === "signature" ? "Type your signature…"
    : field.type === "initials" ? "Type initials…"
    : field.type === "date"     ? "e.g. 09/03/2026"
    : "Type text…";

  return (
    <div
      onMouseDown={e => e.stopPropagation()}
      onClick={e => e.stopPropagation()}
      style={{
        position: "absolute",
        top: field.height + 10,
        left: 0,
        width: 264,
        zIndex: 9999,
        background: "#ffffff",
        borderRadius: 14,
        boxShadow: "0 10px 40px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.08)",
        border: `2px solid ${accent.border}`,
        padding: "12px 14px 10px",
      }}
    >
      <div style={{
        position: "absolute", top: -8, left: 18,
        width: 14, height: 14, background: "#fff",
        border: `2px solid ${accent.border}`,
        borderBottom: "none", borderRight: "none",
        transform: "rotate(45deg)",
      }} />

      <div className="mb-3">
        <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 block mb-1">
          {field.type === "signature" ? "Signature Text"
           : field.type === "initials" ? "Initials"
           : "Value"}
        </label>
        <input
          ref={inputRef}
          type="text"
          value={field.value || ""}
          onChange={e => onValueChange(field.id, e.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 transition-all"
          style={{
            fontFamily: isSigned ? (field.font || FONT_OPTIONS[0].value) : "inherit",
            fontSize: isSigned ? 22 : 13,
            color: "#1a1a1a",
            lineHeight: 1.3,
          }}
        />
      </div>

      {isSigned && (
        <div className="mb-3">
          <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 block mb-1.5">
            Font Style
          </label>
          <div className="grid grid-cols-2 gap-1">
            {FONT_OPTIONS.map(f => (
              <button
                key={f.value}
                onClick={() => onFontChange(field.id, f.value)}
                className="px-2 py-1.5 rounded-lg border text-left transition-all truncate"
                style={{
                  fontFamily: f.value,
                  fontSize: 13,
                  borderColor: field.font === f.value ? accent.dot : "#e5e7eb",
                  backgroundColor: field.font === f.value ? accent.light : "#fafafa",
                  color: field.font === f.value ? accent.text : "#374151",
                  fontWeight: field.font === f.value ? 700 : 400,
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
        <button
          onClick={() => onRemove(field.id)}
          className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors"
        >
          Remove field
        </button>
        <button
          onClick={onClose}
          className="text-xs px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition-colors"
        >
          Done ✓
        </button>
      </div>
    </div>
  );
}

/* ─── DraggableField ──────────────────────────────────────────────────────── */

function DraggableField({
  field, signer, isSelected, onSelect, onMove, onRemove,
  onValueChange, onFontChange, accent,
}) {
  const dragging   = useRef(false);
  const hasDragged = useRef(false);
  const offset     = useRef({ x: 0, y: 0 });

  const handleMouseDown = useCallback((e) => {
    if (e.target.closest("[data-popover]")) return;
    e.preventDefault();
    e.stopPropagation();

    dragging.current   = true;
    hasDragged.current = false;

    const parent     = e.currentTarget.closest(".pdf-overlay");
    const parentRect = parent.getBoundingClientRect();
    offset.current = {
      x: e.clientX - parentRect.left - field.x,
      y: e.clientY - parentRect.top  - field.y,
    };

    const onMouseMove = (ev) => {
      if (!dragging.current) return;
      hasDragged.current = true;
      const pr = parent.getBoundingClientRect();
      const nx = ev.clientX - pr.left - offset.current.x;
      const ny = ev.clientY - pr.top  - offset.current.y;
      onMove(field.id, Math.max(0, nx), Math.max(0, ny));
    };

    const onMouseUp = () => {
      dragging.current = false;
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup",   onMouseUp);
      if (!hasDragged.current) onSelect();
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup",   onMouseUp);
  }, [field.id, field.x, field.y, onMove, onSelect]);

  const isSigned     = field.type === "signature" || field.type === "initials";
  const hasValue     = field.value && field.value.trim().length > 0;
  const filledAndIdle = hasValue && !isSelected;

  const FIELD_META = {
    signature: { label: "Signature",  hint: "click to sign" },
    initials:  { label: "Initials",   hint: "click to add" },
    date:      { label: "Date",       hint: "click to set" },
    text:      { label: "Text field", hint: "click to type" },
  };
  const meta = FIELD_META[field.type] || { label: field.type, hint: "" };

  return (
    <div
      onMouseDown={handleMouseDown}
      className="draggable-field"
      style={{
        position: "absolute",
        left: field.x, top: field.y,
        width: field.width, height: field.height,
        userSelect: "none", cursor: "grab", borderRadius: 8,
        border: filledAndIdle ? "2px solid transparent" : `2px solid ${isSelected ? accent.dot : accent.border}`,
        backgroundColor: filledAndIdle ? "transparent" : isSelected ? accent.light : "#ffffff",
        boxShadow: filledAndIdle ? "none" : isSelected ? `0 0 0 3px ${accent.dot}28, 0 4px 16px rgba(0,0,0,0.13)` : "0 2px 6px rgba(0,0,0,0.07)",
        display: "flex", alignItems: "center",
        overflow: "visible",
        transition: "border-color 0.15s, box-shadow 0.15s, background-color 0.15s",
      }}
    >
      {!filledAndIdle && (
        <div style={{ width: 4, borderRadius: "6px 0 0 6px", backgroundColor: accent.dot, alignSelf: "stretch", flexShrink: 0 }} />
      )}

      <div style={{ flex: 1, minWidth: 0, padding: filledAndIdle ? "0 0" : "4px 8px", overflow: "hidden" }}>
        {hasValue && isSigned ? (
          <p style={{ fontFamily: field.font || FONT_OPTIONS[0].value, fontSize: field.type === "initials" ? 22 : 24, color: "#111827", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", lineHeight: 1.1, margin: 0, padding: 0 }}>
            {field.value}
          </p>
        ) : hasValue ? (
          <p style={{ fontSize: 11, color: "#374151", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", margin: 0 }}>
            {field.value}
          </p>
        ) : (
          <>
            <p style={{ fontSize: 10, fontWeight: 700, color: accent.text, margin: 0 }}>{meta.label}</p>
            <p style={{ fontSize: 9, color: "#9ca3af", margin: "2px 0 0", fontStyle: "italic" }}>{signer.name} · {meta.hint}</p>
          </>
        )}
      </div>

      <button
        onMouseDown={e => e.stopPropagation()}
        onClick={e => { e.stopPropagation(); onRemove(field.id); }}
        title="Remove field"
        className="field-delete-btn"
        style={{
          position: "absolute", top: -10, right: -10,
          width: 22, height: 22, borderRadius: "50%",
          backgroundColor: "#ef4444", color: "#fff", fontSize: 10,
          display: "flex", alignItems: "center", justifyContent: "center",
          border: "2px solid white", cursor: "pointer",
          boxShadow: "0 2px 6px rgba(0,0,0,0.25)",
          opacity: isSelected ? 1 : 0,
          transition: "opacity 0.15s, transform 0.1s",
          pointerEvents: isSelected ? "auto" : "none",
          zIndex: 10,
        }}
      >✕</button>

      {isSelected && (
        <div data-popover="true">
          <FieldEditPopover
            field={field} accent={accent}
            onValueChange={onValueChange} onFontChange={onFontChange}
            onRemove={onRemove} onClose={() => {}}
          />
        </div>
      )}
    </div>
  );
}

/* ─── PlaceFieldsStep ─────────────────────────────────────────────────────── */

function PlaceFieldsStep({ receivers, document, onNext, onBack }) {
  const [fileUrl,         setFileUrl]         = useState(null);
  const [pageIndex,       setPageIndex]       = useState(0);
  const [pageCount,       setPageCount]       = useState(1);
  const [fields,          setFields]          = useState([]);
  const [activeSigner,    setActiveSigner]    = useState(0);
  const [selectedFieldId, setSelectedFieldId] = useState(null);
  const [activeFont,      setActiveFont]      = useState(FONT_OPTIONS[0].value);
  const [showFontPicker,  setShowFontPicker]  = useState(false);

  useEffect(() => {
    if (!window.__fontsInjected) {
      const link = window.document.createElement("link");
      link.rel = "stylesheet"; link.href = GOOGLE_FONTS_URL;
      window.document.head.appendChild(link);
      window.__fontsInjected = true;
    }
    if (!window.__fieldCssInjected) {
      const style = window.document.createElement("style");
      style.textContent = `
        .draggable-field:hover .field-delete-btn { opacity: 1 !important; pointer-events: auto !important; }
        .draggable-field .field-delete-btn:hover  { background-color: #dc2626 !important; transform: scale(1.15); }
      `;
      window.document.head.appendChild(style);
      window.__fieldCssInjected = true;
    }
  }, []);

  useEffect(() => {
    if (document?.file_path) {
      supabase.storage.from("documents").createSignedUrl(document.file_path, 3600)
        .then(({ data }) => { if (data?.signedUrl) setFileUrl(data.signedUrl); });
    }
  }, [document]);

  const addField = (type) => {
    const existingCount = fields.filter(f => f.signerIndex === activeSigner && f.page === pageIndex).length;
    const newField = {
      id: makeFieldId(), type,
      x: 60 + Math.random() * 60, y: 80 + existingCount * 70,
      width: type === "signature" ? 200 : 168,
      height: type === "signature" ? 58 : 48,
      signerIndex: activeSigner, page: pageIndex,
      signerName: receivers[activeSigner].name,
      font: activeFont, value: "",
    };
    setFields(p => [...p, newField]);
    setSelectedFieldId(newField.id);
  };

  const moveField        = useCallback((id, x, y) => setFields(p => p.map(f => f.id === id ? { ...f, x, y } : f)), []);
  const removeField      = useCallback((id) => { setFields(p => p.filter(f => f.id !== id)); setSelectedFieldId(null); }, []);
  const updateFieldValue = useCallback((id, value) => setFields(p => p.map(f => f.id === id ? { ...f, value } : f)), []);
  const updateFieldFont  = useCallback((id, font) => { setFields(p => p.map(f => f.id === id ? { ...f, font } : f)); setActiveFont(font); }, []);

  const currentPageFields = fields.filter(f => f.page === pageIndex);

  /* ── Pan-scroll: click-drag on the canvas background to scroll ── */
  const canvasRef   = useRef(null);
  const isPanning   = useRef(false);
  const panStart    = useRef({ x: 0, y: 0, sl: 0, st: 0 });
  const panMoved    = useRef(false);

  const handleCanvasMouseDown = useCallback((e) => {
    // Only pan when clicking the background (not a field)
    if (e.target.closest(".draggable-field")) return;
    isPanning.current = true;
    panMoved.current  = false;
    panStart.current  = {
      x: e.clientX, y: e.clientY,
      sl: canvasRef.current.scrollLeft,
      st: canvasRef.current.scrollTop,
    };
    canvasRef.current.style.cursor = "grabbing";
    e.preventDefault();
  }, []);

  const handleCanvasMouseMove = useCallback((e) => {
    if (!isPanning.current) return;
    const dx = e.clientX - panStart.current.x;
    const dy = e.clientY - panStart.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) panMoved.current = true;
    canvasRef.current.scrollLeft = panStart.current.sl - dx;
    canvasRef.current.scrollTop  = panStart.current.st - dy;
  }, []);

  const handleCanvasMouseUp = useCallback((e) => {
    isPanning.current = false;
    if (canvasRef.current) canvasRef.current.style.cursor = "grab";
    // Only deselect field if we didn't pan
    if (!panMoved.current && !e.target.closest(".draggable-field")) {
      setSelectedFieldId(null);
    }
  }, []);

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center gap-4 flex-shrink-0 shadow-sm">
        <button onClick={onBack} className="flex items-center gap-1 text-gray-500 hover:text-gray-800 text-sm transition-colors">
          <ChevronIcon dir="left" /> Back
        </button>
        <div className="flex items-center gap-0 ml-2 border border-gray-200 rounded-lg overflow-hidden">
          <button onClick={() => setPageIndex(p => Math.max(0, p - 1))} disabled={pageIndex === 0} className="px-2 py-1.5 hover:bg-gray-50 disabled:opacity-30 transition-colors"><ChevronIcon dir="left" /></button>
          <span className="text-sm text-gray-600 px-3 border-x border-gray-200">{pageIndex + 1} / {pageCount}</span>
          <button onClick={() => setPageIndex(p => Math.min(pageCount - 1, p + 1))} disabled={pageIndex === pageCount - 1} className="px-2 py-1.5 hover:bg-gray-50 disabled:opacity-30 transition-colors"><ChevronIcon dir="right" /></button>
        </div>
        <div className="flex-1 text-center">
          <span className="text-sm font-semibold text-gray-700 truncate max-w-xs inline-block">{document.file_name}</span>
        </div>
        <button
          onClick={() => { if (fields.length === 0) { alert("Please add at least one field to the PDF"); return; } onNext(fields); }}
          className="px-5 py-2 text-white rounded-xl text-sm font-semibold bg-red-500 hover:bg-red-600 transition-colors shadow-sm"
        >
          Next: Review →
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div
          ref={canvasRef}
          className="flex-1 overflow-auto bg-[#dedede] flex items-start justify-center p-8"
          style={{ cursor: "grab", userSelect: "none" }}
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onMouseLeave={handleCanvasMouseUp}
        >
          {!fileUrl ? (
            <div className="flex items-center justify-center w-full h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-red-500 border-t-transparent mx-auto mb-3" />
                <p className="text-gray-400 text-sm">Loading PDF…</p>
              </div>
            </div>
          ) : (
            <div className="relative bg-white shadow-xl" style={{ display: "inline-block" }}>
              <Document file={fileUrl} onLoadSuccess={({ numPages }) => setPageCount(numPages)}>
                <Page pageNumber={pageIndex + 1} renderTextLayer={false} renderAnnotationLayer={false} />
              </Document>
              <div className="absolute inset-0 pdf-overlay" style={{ pointerEvents: "none" }}>
                {currentPageFields.map(f => (
                  <div key={f.id} style={{ pointerEvents: "all" }}>
                    <DraggableField
                      field={f} signer={receivers[f.signerIndex]}
                      isSelected={selectedFieldId === f.id}
                      onSelect={() => setSelectedFieldId(f.id)}
                      onMove={moveField} onRemove={removeField}
                      onValueChange={updateFieldValue} onFontChange={updateFieldFont}
                      accent={SIGNER_ACCENTS[f.signerIndex % SIGNER_ACCENTS.length]}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="w-72 bg-white border-l border-gray-100 flex flex-col overflow-y-auto flex-shrink-0">
          <div className="px-4 pt-5 pb-4 border-b border-gray-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Signers</p>
            {receivers.map((r, idx) => {
              const accent   = SIGNER_ACCENTS[idx % SIGNER_ACCENTS.length];
              const initials = r.name ? r.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase() : String(idx + 1);
              const isActive = activeSigner === idx;
              const count    = fields.filter(f => f.signerIndex === idx).length;
              return (
                <button key={idx} onClick={() => setActiveSigner(idx)}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl mb-1 transition-all text-left"
                  style={{ backgroundColor: isActive ? accent.light : "transparent", border: `1.5px solid ${isActive ? accent.dot : "transparent"}` }}>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 text-white" style={{ backgroundColor: accent.dot }}>{initials}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate text-gray-800">{r.name || `Signer ${idx + 1}`}</div>
                    <div className="text-[10px] text-gray-400 truncate">{r.email}</div>
                  </div>
                  {count > 0 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white" style={{ backgroundColor: accent.dot }}>{count}</span>}
                </button>
              );
            })}
          </div>

          <div className="px-4 py-4 border-b border-gray-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Default Signature Font</p>
            <button onClick={() => setShowFontPicker(p => !p)}
              className="w-full flex items-center justify-between px-3 py-2.5 border border-gray-200 rounded-xl hover:border-gray-300 transition-colors bg-white">
              <span style={{ fontFamily: activeFont, fontSize: 15, color: "#374151" }}>{FONT_OPTIONS.find(f => f.value === activeFont)?.label}</span>
              <ChevronIcon dir={showFontPicker ? "left" : "right"} />
            </button>
            {showFontPicker && (
              <div className="mt-2 border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                {FONT_OPTIONS.map(font => (
                  <button key={font.value} onClick={() => { setActiveFont(font.value); if (selectedFieldId) updateFieldFont(selectedFieldId, font.value); setShowFontPicker(false); }}
                    className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-gray-50 transition-colors text-left"
                    style={{ backgroundColor: activeFont === font.value ? "#fef2f2" : undefined }}>
                    <span style={{ fontFamily: font.value, fontSize: 15, color: "#374151" }}>{font.label}</span>
                    {activeFont === font.value && <span className="text-red-500 text-xs">✓</span>}
                  </button>
                ))}
              </div>
            )}
            <p className="text-[10px] text-gray-400 mt-2 italic">Click any field on the PDF to edit its text and font directly.</p>
          </div>

          <div className="px-4 py-4">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Add Field</p>
            <button onClick={() => addField("signature")}
              className="w-full flex items-center gap-3 px-3 py-3 border border-gray-200 rounded-xl hover:border-red-300 hover:bg-red-50 transition-all text-left group mb-2">
              <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center text-base group-hover:bg-red-100 transition-colors">✏️</div>
              <div>
                <p className="text-sm font-semibold text-gray-700 group-hover:text-red-600 transition-colors">Signature</p>
                <p className="text-[10px] text-gray-400">Required</p>
              </div>
              <span className="ml-auto text-gray-300 group-hover:text-red-400 text-xl leading-none">+</span>
            </button>
            {[
              { type: "initials", icon: "Aa", label: "Initials" },
              { type: "date",     icon: "▦",  label: "Date"     },
              { type: "text",     icon: "¶",  label: "Text"     },
            ].map(({ type, icon, label }) => (
              <button key={type} onClick={() => addField(type)}
                className="w-full flex items-center gap-3 px-3 py-2.5 border border-gray-100 rounded-xl hover:bg-gray-50 transition-all text-left group mb-1">
                <div className="w-7 h-7 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center text-xs font-bold text-gray-500 transition-colors">{icon}</div>
                <span className="text-sm text-gray-600">{label}</span>
                <span className="ml-auto text-gray-300 text-lg leading-none">+</span>
              </button>
            ))}
          </div>

          <div className="mt-auto px-4 pb-5">
            <div className="rounded-xl px-3 py-2.5 text-xs"
              style={{ backgroundColor: SIGNER_ACCENTS[activeSigner % SIGNER_ACCENTS.length].light, border: `1px solid ${SIGNER_ACCENTS[activeSigner % SIGNER_ACCENTS.length].border}`, color: SIGNER_ACCENTS[activeSigner % SIGNER_ACCENTS.length].text }}>
              <span className="font-bold">Adding for: </span>
              {receivers[activeSigner]?.name || `Signer ${activeSigner + 1}`}
              {"  ·  "}
              <span style={{ fontFamily: activeFont }}>{FONT_OPTIONS.find(f => f.value === activeFont)?.label}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── ReviewStep ──────────────────────────────────────────────────────────── */

function ReviewStep({ receivers, fields, document, onBack, onSend }) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSend = async () => {
    setIsSubmitting(true);
    await onSend(receivers, fields);
    setIsSubmitting(false);
  };

  const FIELD_LABELS = {
    signature: "✏️ Signature",
    initials:  "Aa Initials",
    date:      "▦ Date",
    text:      "¶ Text",
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-8 py-6 border-b border-gray-100">
          <h2 className="text-2xl font-bold text-gray-900">Review & Send</h2>
          <p className="text-sm text-gray-400 mt-1">{document.file_name}</p>
        </div>
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="mb-8">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3">Signers ({receivers.length})</h3>
            <div className="space-y-2">
              {receivers.map((r, idx) => {
                const accent = SIGNER_ACCENTS[idx % SIGNER_ACCENTS.length];
                return (
                  <div key={idx} className="rounded-xl px-4 py-3 flex items-center gap-3 border" style={{ borderColor: accent.border, backgroundColor: accent.light }}>
                    <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm text-white flex-shrink-0" style={{ backgroundColor: accent.dot }}>{idx + 1}</div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900 text-sm">{r.name}</p>
                      <p className="text-xs text-gray-500">{r.email}</p>
                    </div>
                    <span className="text-xs text-gray-400">{fields.filter(f => f.signerIndex === idx).length} field(s)</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3">Fields ({fields.length})</h3>
            <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 space-y-2">
              {fields.map(f => {
                const accent   = SIGNER_ACCENTS[f.signerIndex % SIGNER_ACCENTS.length];
                const isSigned = f.type === "signature" || f.type === "initials";
                return (
                  <div key={f.id} className="flex items-center justify-between py-2 px-3 bg-white rounded-lg border border-gray-100">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-6 rounded-full" style={{ backgroundColor: accent.dot }} />
                      <div>
                        <p className="text-sm font-medium text-gray-800">{FIELD_LABELS[f.type] || f.type}</p>
                        <p className="text-[10px] text-gray-400">{receivers[f.signerIndex].name} · Page {f.page + 1}</p>
                      </div>
                    </div>
                    {f.value ? (
                      <span style={{ fontFamily: isSigned ? f.font : "inherit", fontSize: isSigned ? 18 : 11, color: "#374151", maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>
                        {f.value}
                      </span>
                    ) : (
                      <span className="text-[10px] text-gray-300 italic">signer fills</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="px-8 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-3">
          <button onClick={onBack} disabled={isSubmitting}
            className="px-6 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-xl hover:bg-white transition-colors disabled:opacity-50">
            Back
          </button>
          <button onClick={handleSend} disabled={isSubmitting}
            className="px-6 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2 shadow-sm">
            {isSubmitting ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Sending…</> : "Send Requests"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Root ────────────────────────────────────────────────────────────────── */

export default function SignMultiple() {
  useBlockBackNavigation(true);

  const navigate  = useNavigate();
  const location  = useLocation();
  const document  = location.state?.document;

  const [step,       setStep]       = useState("signers");
  const [receivers,  setReceivers]  = useState([]);
  const [fields,     setFields]     = useState([]);
  const [senderInfo, setSenderInfo] = useState({ id: "", name: "" });

  // ── Grab user id AND display name ─────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const u = data?.user;
      if (!u) return;
      setSenderInfo({
        id:   u.id,
        name: u.user_metadata?.full_name || u.email?.split("@")[0] || "",
      });
    });
  }, []);

  useEffect(() => {
    if (!document) navigate("/dashboard", { replace: true });
  }, [document, navigate]);

  if (!document) return null;

  const handleSend = async (recvs, flds) => {
    try {
      const { data, error } = await supabase
        .from("signature_requests")
        .insert({
          document_name:   document.file_name,
          document_path:   document.file_path,
          sender_id:       senderInfo.id,    // ← owner — lets dashboard filter by sender
          sender_name:     senderInfo.name,
          receivers:       recvs,
          fields:          flds,
          signer_statuses: {},
          status:          "pending",
          expires_at:      new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      try {
        const appBaseUrl = import.meta.env.VITE_APP_URL || window.location.origin;
        await supabase.functions.invoke("send-signature-email", {
          body: {
            receivers: recvs.map(r => ({
              name:    r.name,
              email:   r.email,
              // ← uses /sign-request route (matches SignRequest.jsx)
              signUrl: `${appBaseUrl}/sign-request/${data.id}?email=${encodeURIComponent(r.email)}`,
            })),
            documentName: document.file_name,
            senderName:   senderInfo.name,
            requestId:    data.id,
          },
        });
      } catch (emailErr) {
        console.warn("Email sending skipped:", emailErr.message);
      }

      setStep("success");
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  if (step === "signers")
    return <AddSignersStep document={document} onNext={s => { setReceivers(s); setStep("fields"); }} onCancel={() => navigate("/dashboard")} />;

  if (step === "fields")
    return <PlaceFieldsStep receivers={receivers} document={document} onNext={f => { setFields(f); setStep("review"); }} onBack={() => setStep("signers")} />;

  if (step === "review")
    return <ReviewStep receivers={receivers} fields={fields} document={document} onBack={() => setStep("fields")} onSend={handleSend} />;

  if (step === "success")
    return (
      <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 text-center">
          <div className="w-16 h-16 bg-green-50 border-2 border-green-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl text-green-600">✓</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Sent Successfully!</h2>
          <p className="text-gray-500 mb-2">
            Signature requests sent to{" "}
            <span className="font-semibold text-gray-800">{receivers.length}</span>{" "}
            signer{receivers.length !== 1 ? "s" : ""}.
          </p>
          <p className="text-sm text-gray-400 mb-6">They'll receive an email with a link to sign.</p>
          <button onClick={() => navigate("/dashboard")} className="w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold transition-colors shadow-sm">
            Go to Dashboard
          </button>
        </div>
      </div>
    );
}