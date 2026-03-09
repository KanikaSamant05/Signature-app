/**
 * SignRequest.jsx  ─  route: /sign-request/:requestId?email=signer@email.com
 *
 * Page a SIGNER opens from their email link (multi-signer flow).
 * - Loads the PDF and shows only the fields assigned to this signer
 * - Lets them fill in each field and pick a signature font
 * - On submit: writes their entry to signer_statuses in DB
 * - If ALL signers done → status flips to "completed" automatically
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { Document, Page } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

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

const FIELD_META = {
  signature: { label: "Signature",  placeholder: "Type your signature…", isScript: true  },
  initials:  { label: "Initials",   placeholder: "Type initials…",        isScript: true  },
  date:      { label: "Date",       placeholder: "e.g. 09/03/2026",       isScript: false },
  text:      { label: "Text",       placeholder: "Type here…",            isScript: false },
};

/* ─── Icons ───────────────────────────────────────────────────────────────── */

const ChevronIcon = ({ dir = "left" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
    <path d={dir === "left" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ─── FieldOverlay — renders one field on the PDF ───────────────────────────── */

function FieldOverlay({ field, value, font, isFocused, onClick }) {
  const meta   = FIELD_META[field.type] || { label: field.type, isScript: false };
  const hasVal = value?.trim().length > 0;

  return (
    <div
      className="field-overlay"
      onClick={onClick}
      style={{
        position:        "absolute",
        left:            field.x,
        top:             field.y,
        width:           field.width,
        height:          field.height,
        cursor:          "pointer",
        borderRadius:    6,
        border:          isFocused  ? "2px solid #ef4444"
                       : hasVal     ? "2px solid transparent"
                       :              "2px dashed #fca5a5",
        backgroundColor: isFocused  ? "#fff1f2"
                       : hasVal     ? "transparent"
                       :              "#fff5f5",
        display:         "flex",
        alignItems:      "center",
        padding:         hasVal ? "0 2px" : "0 8px",
        transition:      "all 0.15s",
        boxShadow:       isFocused ? "0 0 0 3px #fecaca" : "none",
        overflow:        "hidden",
      }}
    >
      {hasVal ? (
        <p style={{
          fontFamily:   meta.isScript ? (font || FONT_OPTIONS[0].value) : "inherit",
          fontSize:     field.type === "signature" ? 24 : field.type === "initials" ? 20 : 12,
          color:        "#111827",
          margin:       0,
          whiteSpace:   "nowrap",
          overflow:     "hidden",
          textOverflow: "ellipsis",
          lineHeight:   1.1,
        }}>
          {value}
        </p>
      ) : (
        <p style={{ fontSize: 10, color: "#f87171", margin: 0, fontStyle: "italic" }}>
          {meta.label} — click to fill
        </p>
      )}
    </div>
  );
}

/* ─── FieldInputPanel — sidebar editor for focused field ──────────────────── */

function FieldInputPanel({ field, value, font, onValueChange, onFontChange, onDone }) {
  const inputRef = useRef(null);
  const meta     = FIELD_META[field.type] || { label: field.type, placeholder: "Type here…", isScript: false };

  useEffect(() => { inputRef.current?.focus(); }, [field.id]);

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-lg p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-bold text-gray-800">{meta.label}</p>
        <button
          onClick={onDone}
          className="text-xs px-3 py-1.5 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors"
        >
          Done ✓
        </button>
      </div>

      <input
        ref={inputRef}
        type="text"
        value={value || ""}
        onChange={e => onValueChange(field.id, e.target.value)}
        placeholder={meta.placeholder}
        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 transition-all"
        style={{
          fontFamily: meta.isScript ? (font || FONT_OPTIONS[0].value) : "inherit",
          fontSize:   meta.isScript ? 22 : 14,
          color:      "#111827",
        }}
      />

      {/* Font picker — signature / initials only */}
      {meta.isScript && (
        <div className="mt-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">Font Style</p>
          <div className="grid grid-cols-2 gap-1.5">
            {FONT_OPTIONS.map(f => (
              <button
                key={f.value}
                onClick={() => onFontChange(field.id, f.value)}
                className="px-2 py-1.5 rounded-lg border text-left text-xs truncate transition-all"
                style={{
                  fontFamily:      f.value,
                  fontSize:        13,
                  borderColor:     font === f.value ? "#ef4444" : "#e5e7eb",
                  backgroundColor: font === f.value ? "#fef2f2" : "#fafafa",
                  color:           font === f.value ? "#b91c1c" : "#374151",
                  fontWeight:      font === f.value ? 700 : 400,
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Main SignRequest page ───────────────────────────────────────────────── */

export default function SignRequest() {
  const { requestId }  = useParams();
  const [searchParams] = useSearchParams();
  const signerEmail    = (searchParams.get("email") || "").toLowerCase().trim();

  const [request,       setRequest]       = useState(null);
  const [fileUrl,       setFileUrl]       = useState(null);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState("");
  const [pageIndex,     setPageIndex]     = useState(0);
  const [pageCount,     setPageCount]     = useState(1);
  const [values,        setValues]        = useState({});   // { fieldId: "text" }
  const [fonts,         setFonts]         = useState({});   // { fieldId: "fontCss" }
  const [focusedId,     setFocusedId]     = useState(null);
  const [submitting,    setSubmitting]    = useState(false);
  const [done,          setDone]          = useState(false);
  const [alreadySigned, setAlreadySigned] = useState(false);

  /* inject Google Fonts once */
  useEffect(() => {
    if (!window.__fontsInjected) {
      const link = document.createElement("link");
      link.rel = "stylesheet"; link.href = GOOGLE_FONTS_URL;
      document.head.appendChild(link);
      window.__fontsInjected = true;
    }
  }, []);

  /* load the signature request */
  useEffect(() => {
    if (!requestId)   { setError("Invalid link.");                                             setLoading(false); return; }
    if (!signerEmail) { setError("No email in link — please use the link from your email.");   setLoading(false); return; }

    (async () => {
      const { data, error: dbErr } = await supabase
        .from("signature_requests").select("*")
        .eq("id", requestId).single();

      if (dbErr || !data) { setError("Request not found or link is invalid."); setLoading(false); return; }

      if (data.expires_at && new Date(data.expires_at) < new Date()) {
        setError("This signing link has expired."); setLoading(false); return;
      }

      const receivers  = data.receivers || [];
      const isReceiver = receivers.some(r => r.email?.toLowerCase() === signerEmail);
      if (!isReceiver) { setError("This link is not valid for your email address."); setLoading(false); return; }

      const statuses = data.signer_statuses || {};
      if (statuses[signerEmail]?.signed) {
        setAlreadySigned(true); setRequest(data); setLoading(false); return;
      }

      setRequest(data);

      /* seed default fonts from field definitions */
      const myFields  = (data.fields || []).filter(
        f => receivers[f.signerIndex]?.email?.toLowerCase() === signerEmail
      );
      const initFonts = {};
      myFields.forEach(f => { initFonts[f.id] = f.font || FONT_OPTIONS[0].value; });
      setFonts(initFonts);

      /* get signed PDF URL */
      if (data.document_path) {
        const { data: urlData } = await supabase.storage
          .from("documents").createSignedUrl(data.document_path, 3600);
        if (urlData?.signedUrl) setFileUrl(urlData.signedUrl);
      }

      setLoading(false);
    })();
  }, [requestId, signerEmail]);

  /* ── derived ── */
  const receivers   = request?.receivers || [];
  const signerIndex = receivers.findIndex(r => r.email?.toLowerCase() === signerEmail);
  const signer      = receivers[signerIndex] || {};

  const myFields          = (request?.fields || []).filter(
    f => receivers[f.signerIndex]?.email?.toLowerCase() === signerEmail
  );
  const currentPageFields = myFields.filter(f => f.page === pageIndex);
  const emptyRequired     = myFields.filter(
    f => (f.type === "signature" || f.type === "initials") && !values[f.id]?.trim()
  );
  const canSubmit = emptyRequired.length === 0 && myFields.length > 0;
  const focusedField = focusedId ? myFields.find(f => f.id === focusedId) : null;

  /* ── handlers ── */
  const handleValueChange = useCallback((id, val) => setValues(p => ({ ...p, [id]: val })), []);
  const handleFontChange  = useCallback((id, fnt) => setFonts(p => ({ ...p, [id]: fnt })), []);

  const handleSubmit = async () => {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    try {
      const fieldValues = {};
      myFields.forEach(f => { fieldValues[f.id] = { value: values[f.id] || "", font: fonts[f.id] || "" }; });

      /* read fresh to avoid overwriting other signers */
      const { data: fresh } = await supabase
        .from("signature_requests").select("signer_statuses, receivers")
        .eq("id", requestId).single();

      const updatedStatuses = {
        ...(fresh?.signer_statuses || {}),
        [signerEmail]: { signed: true, signed_at: new Date().toISOString(), field_values: fieldValues },
      };

      const allReceivers = fresh?.receivers || receivers;
      const signedCount  = Object.values(updatedStatuses).filter(s => s.signed).length;
      const allDone      = signedCount >= allReceivers.length;

      const { error: updateErr } = await supabase
        .from("signature_requests")
        .update({ signer_statuses: updatedStatuses, status: allDone ? "completed" : "pending" })
        .eq("id", requestId);

      if (updateErr) throw updateErr;
      setDone(true);
    } catch (err) {
      alert("Error saving signature: " + err.message);
    }
    setSubmitting(false);
  };

  /* ── Loading / error / done states ── */

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-red-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500 text-sm">Loading document…</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
        <div className="text-4xl mb-4">⚠️</div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Cannot Open Document</h2>
        <p className="text-gray-500 text-sm">{error}</p>
      </div>
    </div>
  );

  if (alreadySigned) {
    const statuses    = request?.signer_statuses || {};
    const total       = (request?.receivers || []).length;
    const signedCount = Object.values(statuses).filter(s => s.signed).length;
    const isComplete  = request?.status === "completed";
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-50 border-2 border-green-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">✓</span>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Already Signed</h2>
          <p className="text-gray-500 text-sm mb-6">
            You've already signed <strong>{request?.document_name}</strong>.
          </p>
          <div className="bg-gray-50 rounded-xl p-4 text-left">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Overall Progress</p>
            <div className="flex items-center gap-3 mb-3">
              <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all"
                  style={{ width: `${total ? (signedCount / total) * 100 : 0}%`, backgroundColor: isComplete ? "#10b981" : "#f59e0b" }} />
              </div>
              <span className="text-xs font-bold text-gray-600">{signedCount}/{total}</span>
            </div>
            {(request?.receivers || []).map((r, i) => {
              const signed = statuses[r.email?.toLowerCase()]?.signed;
              return (
                <div key={i} className="flex items-center gap-2 py-1.5">
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white flex-shrink-0 ${signed ? "bg-emerald-500" : "bg-amber-400"}`}>
                    {signed ? "✓" : "…"}
                  </div>
                  <span className="text-xs text-gray-700 flex-1 truncate">{r.name}</span>
                  <span className={`text-[10px] font-semibold ${signed ? "text-emerald-600" : "text-amber-600"}`}>
                    {signed ? "Signed" : "Pending"}
                  </span>
                </div>
              );
            })}
            {isComplete && (
              <div className="mt-3 pt-3 border-t border-gray-200">
                <p className="text-xs font-bold text-emerald-600">🎉 All signers have completed!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (done) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
        <div className="w-16 h-16 bg-green-50 border-2 border-green-200 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-3xl text-green-600">✓</span>
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Signature Submitted!</h2>
        <p className="text-gray-500 text-sm mb-1">
          Thank you, <strong>{signer.name}</strong>.
        </p>
        <p className="text-gray-400 text-xs">
          Your signature on <strong>{request?.document_name}</strong> has been saved.<br />
          You'll be notified once all parties have signed.
        </p>
      </div>
    </div>
  );

  /* ── Pan-scroll: click-drag the canvas background to scroll ── */
  const canvasRef    = useRef(null);
  const isPanningRef = useRef(false);
  const panStart     = useRef({ x: 0, y: 0, sl: 0, st: 0 });
  const panMoved     = useRef(false);

  const handleCanvasMouseDown = useCallback((e) => {
    if (e.target.closest(".field-overlay")) return;
    isPanningRef.current = true;
    panMoved.current     = false;
    panStart.current     = {
      x: e.clientX, y: e.clientY,
      sl: canvasRef.current.scrollLeft,
      st: canvasRef.current.scrollTop,
    };
    canvasRef.current.style.cursor = "grabbing";
    e.preventDefault();
  }, []);

  const handleCanvasMouseMove = useCallback((e) => {
    if (!isPanningRef.current) return;
    const dx = e.clientX - panStart.current.x;
    const dy = e.clientY - panStart.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) panMoved.current = true;
    canvasRef.current.scrollLeft = panStart.current.sl - dx;
    canvasRef.current.scrollTop  = panStart.current.st - dy;
  }, []);

  const handleCanvasMouseUp = useCallback((e) => {
    isPanningRef.current = false;
    if (canvasRef.current) canvasRef.current.style.cursor = "grab";
    if (!panMoved.current && !e?.target?.closest(".field-overlay")) {
      setFocusedId(null);
    }
  }, []);

  /* ── Main signing UI ── */
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">

      {/* Top bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center gap-4 shadow-sm flex-shrink-0">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-8 h-8 bg-red-50 border border-red-200 rounded-lg flex items-center justify-center flex-shrink-0">
            <span className="text-sm">📄</span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-800 truncate">{request?.document_name}</p>
            <p className="text-[10px] text-gray-400">
              Signing as <span className="font-semibold text-gray-600">{signer.name}</span>
            </p>
          </div>
        </div>

        {/* Page nav */}
        {pageCount > 1 && (
          <div className="flex items-center gap-0 border border-gray-200 rounded-lg overflow-hidden">
            <button onClick={() => setPageIndex(p => Math.max(0, p - 1))} disabled={pageIndex === 0}
              className="px-2 py-1.5 hover:bg-gray-50 disabled:opacity-30 transition-colors"><ChevronIcon dir="left" /></button>
            <span className="text-sm text-gray-600 px-3 border-x border-gray-200">{pageIndex + 1} / {pageCount}</span>
            <button onClick={() => setPageIndex(p => Math.min(pageCount - 1, p + 1))} disabled={pageIndex === pageCount - 1}
              className="px-2 py-1.5 hover:bg-gray-50 disabled:opacity-30 transition-colors"><ChevronIcon dir="right" /></button>
          </div>
        )}

        {/* Status badge */}
        {emptyRequired.length > 0 ? (
          <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
            {emptyRequired.length} field{emptyRequired.length !== 1 ? "s" : ""} remaining
          </span>
        ) : (
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
            ✓ Ready to submit
          </span>
        )}

        <button
          onClick={handleSubmit} disabled={!canSubmit || submitting}
          className="px-5 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed rounded-xl transition-colors shadow-sm flex items-center gap-2"
        >
          {submitting
            ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving…</>
            : "Submit Signature"}
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">

        {/* PDF canvas — click-drag to pan */}
        <div
          ref={canvasRef}
          className="flex-1 overflow-auto bg-[#dedede] flex items-start justify-center p-8"
          style={{ cursor: isPanningRef.current ? "grabbing" : "grab", userSelect: "none" }}
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onMouseLeave={handleCanvasMouseUp}
        >
          {!fileUrl ? (
            <div className="flex items-center justify-center w-full h-full">
              <div className="animate-spin rounded-full h-10 w-10 border-2 border-red-500 border-t-transparent" />
            </div>
          ) : (
            <div className="relative bg-white shadow-xl" style={{ display: "inline-block" }}>
              <Document file={fileUrl} onLoadSuccess={({ numPages }) => setPageCount(numPages)}>
                <Page pageNumber={pageIndex + 1} renderTextLayer={false} renderAnnotationLayer={false} />
              </Document>
              <div className="absolute inset-0" style={{ pointerEvents: "none" }}>
                {currentPageFields.map(f => (
                  <div key={f.id} style={{ pointerEvents: "all" }}>
                    <FieldOverlay
                      field={f}
                      value={values[f.id] || ""}
                      font={fonts[f.id] || FONT_OPTIONS[0].value}
                      isFocused={focusedId === f.id}
                      onClick={e => { e.stopPropagation(); setFocusedId(f.id); }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="w-72 bg-white border-l border-gray-100 flex flex-col flex-shrink-0 overflow-y-auto">

          {/* Active field editor or hint */}
          <div className="p-4 border-b border-gray-100">
            {focusedField ? (
              <FieldInputPanel
                field={focusedField}
                value={values[focusedField.id] || ""}
                font={fonts[focusedField.id] || FONT_OPTIONS[0].value}
                onValueChange={handleValueChange}
                onFontChange={handleFontChange}
                onDone={() => setFocusedId(null)}
              />
            ) : (
              <div className="bg-gray-50 rounded-xl px-4 py-3 text-xs text-gray-500 text-center">
                👆 Click a highlighted field on the document to fill it
              </div>
            )}
          </div>

          {/* Field checklist */}
          <div className="px-4 pt-4 pb-2 flex-1">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">
              Your Fields ({myFields.length})
            </p>

            {myFields.length === 0 && (
              <p className="text-xs text-gray-400 italic text-center py-4">No fields assigned to you.</p>
            )}

            {myFields.map(f => {
              const filled       = values[f.id]?.trim().length > 0;
              const meta         = FIELD_META[f.type] || { label: f.type };
              const isOnThisPage = f.page === pageIndex;
              const isRequired   = f.type === "signature" || f.type === "initials";
              return (
                <button key={f.id}
                  onClick={() => { if (!isOnThisPage) setPageIndex(f.page); setFocusedId(f.id); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 transition-all text-left hover:bg-gray-50"
                  style={{ border: focusedId === f.id ? "1.5px solid #ef4444" : "1.5px solid transparent", backgroundColor: focusedId === f.id ? "#fff1f2" : undefined }}>
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-bold ${filled ? "bg-emerald-100 text-emerald-600" : isRequired ? "bg-red-100 text-red-500" : "bg-amber-100 text-amber-600"}`}>
                    {filled ? "✓" : isRequired ? "!" : "○"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-700 truncate">
                      {meta.label}
                      {isRequired && !filled && <span className="text-red-400 ml-1 text-[9px]">required</span>}
                    </p>
                    <p className="text-[10px] text-gray-400">
                      Page {f.page + 1}
                      {filled && (
                        <span className="ml-1" style={{ fontFamily: (f.type === "signature" || f.type === "initials") ? (fonts[f.id] || FONT_OPTIONS[0].value) : "inherit", fontSize: (f.type === "signature" || f.type === "initials") ? 13 : 10 }}>
                          · {values[f.id].length > 14 ? values[f.id].slice(0, 14) + "…" : values[f.id]}
                        </span>
                      )}
                    </p>
                  </div>
                  {!isOnThisPage && (
                    <span className="text-[9px] text-gray-400 border border-gray-200 px-1.5 py-0.5 rounded flex-shrink-0">p.{f.page + 1}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Bottom submit */}
          <div className="p-4 border-t border-gray-100">
            {emptyRequired.length > 0 ? (
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 text-xs text-amber-700 text-center mb-3">
                Please fill all required signature fields
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5 text-xs text-emerald-700 text-center mb-3">
                ✓ All required fields filled — ready!
              </div>
            )}
            <button
              onClick={handleSubmit} disabled={!canSubmit || submitting}
              className="w-full py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              {submitting
                ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving…</>
                : "Submit Signature"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}