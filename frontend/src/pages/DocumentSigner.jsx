// src/pages/DocumentSigner.jsx
// Used by: OnlyMeSign → navigate("/document-signer", { state: {...} })
import { useLocation, useNavigate } from "react-router-dom";
import { useState, useRef, useEffect, useCallback } from "react";
import { Document, Page } from "react-pdf";
import SignatureModal from "../components/signer/SignatureModal";
import { saveSignedPDF } from "../utils/SaveSignedPDF";
import { supabase } from "../supabaseClient";
import useBlockBackNavigation from "../hooks/blockBackNavigation";

// ─── Bin Icon ────────────────────────────────────────────────────────────────
function BinIcon({ className = "w-3.5 h-3.5" }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
      <path d="M10 11v6M14 11v6"/>
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
    </svg>
  );
}

// ─── Field definitions ────────────────────────────────────────────────────────
const FIELD_DEFS = {
  signature:    { label: "Signature",     icon: "✒️",  color: "#3b82f6", section: "required" },
  initials:     { label: "Initials",      icon: "AC",  color: "#3b82f6", section: "required", isText: true },
  name:         { label: "Name",          icon: "👤",  color: "#6b7280", section: "optional" },
  date:         { label: "Date",          icon: "📅",  color: "#6b7280", section: "optional" },
  text:         { label: "Text",          icon: "T",   color: "#6b7280", section: "optional", isText: true },
  companyStamp: { label: "Company Stamp", icon: "🔏",  color: "#6b7280", section: "optional" },
};

// ─── Company Stamp Upload Modal ───────────────────────────────────────────────
function StampUploadModal({ onSave, onClose }) {
  const [preview, setPreview] = useState(null);
  const [draggingOver, setDraggingOver] = useState(false);

  const handleFile = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDraggingOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800">Upload Company Stamp</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>
        <div
          onDragOver={(e) => { e.preventDefault(); setDraggingOver(true); }}
          onDragLeave={() => setDraggingOver(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center gap-3 mb-4 transition-colors ${
            draggingOver ? "border-blue-400 bg-blue-50" : "border-gray-300 bg-gray-50"
          }`}
        >
          {preview ? (
            <img src={preview} alt="stamp preview" className="max-h-32 object-contain rounded" />
          ) : (
            <>
              <span className="text-4xl">🔏</span>
              <p className="text-sm text-gray-500 text-center">
                Drag & drop your stamp image here<br/>or choose a file below
              </p>
            </>
          )}
        </div>
        <label className="block w-full cursor-pointer px-4 py-2 bg-gray-100 hover:bg-gray-200
                          border border-gray-300 rounded-lg text-sm text-gray-600 text-center
                          font-medium transition-colors mb-3">
          📁 Choose from device
          <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
        </label>
        <div className="flex gap-3 justify-end">
          <button onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 text-sm hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={() => { if (preview) { onSave(preview); onClose(); } }}
            disabled={!preview}
            className="px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium
                       hover:bg-blue-700 disabled:bg-blue-300 transition-colors"
          >
            Use this stamp
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Signing Options Panel ────────────────────────────────────────────────────
function SigningOptionsPanel({
  signatureData, initialsData, stampData,
  onDragStart, onClickPlace, onEditSignature, onEditInitials, onUploadStamp,
  onSign, isSaving,
}) {
  const requiredTypes = ["signature", "initials"];
  const optionalTypes = ["name", "date", "text", "companyStamp"];

  const getPreview = (type) => {
    if (type === "signature") return signatureData;
    if (type === "initials")  return initialsData;
    return null;
  };

  const renderRow = (type) => {
    const def     = FIELD_DEFS[type];
    const preview = getPreview(type);
    const hasEdit = type === "signature" || type === "initials";
    const isStamp = type === "companyStamp";

    return (
      <div
        key={type}
        draggable
        onDragStart={(e) => onDragStart(e, type)}
        onClick={() => !isStamp && onClickPlace(type)}
        className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2 mb-2
                   cursor-grab active:cursor-grabbing hover:border-blue-400 hover:shadow-sm transition-all select-none"
      >
        <span className="text-gray-300 text-xs leading-none">⠿⠿</span>
        <div
          className="w-8 h-8 rounded-md flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
          style={{ backgroundColor: def.color }}
        >
          {def.isText ? <span className="font-serif italic">{def.icon}</span> : <span>{def.icon}</span>}
        </div>
        <div className="flex-1 min-w-0 overflow-hidden">
          {isStamp && stampData ? (
            <img src={stampData} alt="stamp" className="h-6 object-contain" />
          ) : preview ? (
            preview.type === "typed" ? (
              <span className="text-sm truncate block" style={{ fontFamily: preview.fontFamily, color: preview.color }}>
                {type === "initials" ? preview.initials : preview.fullName}
              </span>
            ) : (preview.type === "draw" || preview.type === "upload") && preview.data ? (
              <img src={preview.data} alt={def.label} className="h-6 object-contain" />
            ) : (
              <span className="text-sm text-gray-400">{def.label}</span>
            )
          ) : (
            <span className="text-sm text-gray-400">{def.label}</span>
          )}
        </div>
        {hasEdit && (
          <button
            onClick={(e) => { e.stopPropagation(); type === "signature" ? onEditSignature() : onEditInitials(); }}
            title={`Edit ${def.label}`}
            className="text-gray-400 hover:text-blue-500 transition-colors ml-1 flex-shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
        )}
        {isStamp && (
          <button
            onClick={(e) => { e.stopPropagation(); onUploadStamp(); }}
            title="Upload company stamp"
            className="text-gray-400 hover:text-blue-500 transition-colors ml-1 flex-shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="w-72 bg-gray-50 border-l border-gray-200 flex flex-col h-full overflow-hidden flex-shrink-0">
      <div className="px-5 py-4 border-b border-gray-200 bg-white">
        <h2 className="text-lg font-semibold text-gray-800">Signing options</h2>
        <p className="text-xs text-gray-400 mt-0.5">Drag or click fields to place on PDF</p>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Required fields</p>
        {requiredTypes.map(renderRow)}
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-5">Optional fields</p>
        {optionalTypes.map(renderRow)}
      </div>
      <div className="px-4 py-4 border-t border-gray-200 bg-white">
        <button
          onClick={onSign}
          disabled={isSaving}
          className="w-full py-3 rounded-xl bg-red-500 hover:bg-red-600 disabled:bg-red-300
                     text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
        >
          {isSaving ? (
            <>
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="white" strokeWidth="4"/>
                <path className="opacity-75" fill="white" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
              Saving…
            </>
          ) : <>Sign <span>→</span></>}
        </button>
      </div>
    </div>
  );
}

// ─── Placed Field overlay ─────────────────────────────────────────────────────
function PlacedField({ field, signatureData, initialsData, stampData, fullName, onMove, onDelete, onUpdate }) {
  const def = FIELD_DEFS[field.type];
  const dragOffset = useRef({ x: 0, y: 0 });

  const renderContent = () => {
    if (field.type === "signature") {
      if (!signatureData) return <span className="text-sm text-gray-400 italic">Signature</span>;
      if (signatureData.type === "typed")
        return <span style={{ fontFamily: signatureData.fontFamily, color: signatureData.color, fontSize: 20 }}>{signatureData.fullName}</span>;
      if (signatureData.data)
        return <img src={signatureData.data} alt="sig" className="h-8 object-contain max-w-[160px]" />;
    }
    if (field.type === "initials") {
      if (initialsData?.type === "typed")
        return (
          <input type="text"
            value={field.customValue ?? initialsData.initials}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onChange={(e) => onUpdate(field.id, e.target.value)}
            placeholder="Initials"
            style={{ fontFamily: initialsData.fontFamily, color: initialsData.color }}
            className="text-lg bg-transparent border-none outline-none w-20 font-semibold"
          />
        );
      if (initialsData?.data)
        return <img src={initialsData.data} alt="init" className="h-6 object-contain max-w-[80px]" />;
      return (
        <input type="text"
          value={field.customValue || ""}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onChange={(e) => onUpdate(field.id, e.target.value)}
          placeholder="Initials"
          className="text-lg bg-transparent border-none outline-none w-20 font-semibold text-gray-700"
        />
      );
    }
    if (field.type === "name")
      return (
        <input type="text"
          value={field.customValue ?? fullName}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onChange={(e) => onUpdate(field.id, e.target.value)}
          placeholder="Name"
          className="text-sm bg-transparent border-none outline-none min-w-[100px] text-gray-800"
        />
      );
    if (field.type === "date")
      return (
        <input type="text"
          value={field.customValue ?? new Date().toLocaleDateString()}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onChange={(e) => onUpdate(field.id, e.target.value)}
          className="text-sm bg-transparent border-none outline-none min-w-[90px] text-gray-800"
        />
      );
    if (field.type === "text")
      return (
        <input type="text"
          value={field.customValue || ""}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onChange={(e) => onUpdate(field.id, e.target.value)}
          placeholder="Type here…"
          className="text-sm bg-transparent border-none outline-none min-w-[120px] text-gray-700 italic"
        />
      );
    if (field.type === "companyStamp") {
      if (stampData) return <img src={stampData} alt="stamp" className="h-14 w-14 object-contain" />;
      return <span className="text-xs text-gray-400">🔏 No stamp uploaded</span>;
    }
    return <span className="text-sm text-gray-400">{def.label}</span>;
  };

  return (
    <div
      style={{ position: "absolute", left: field.x, top: field.y, zIndex: 20, cursor: "move" }}
      onMouseDown={(e) => {
        if (e.target.tagName === "INPUT") return;
        e.stopPropagation();
        const rect = e.currentTarget.getBoundingClientRect();
        dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        const onMove_ = (me) => onMove(field.id, me.clientX, me.clientY, dragOffset.current);
        const onUp = () => { window.removeEventListener("mousemove", onMove_); window.removeEventListener("mouseup", onUp); };
        window.addEventListener("mousemove", onMove_);
        window.addEventListener("mouseup", onUp);
      }}
    >
      <div className="relative group border-2 border-dashed border-blue-400 rounded px-2 py-1
                      bg-white/80 backdrop-blur-sm min-w-[80px] flex items-center gap-1">
        {renderContent()}
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(field.id); }}
          title="Remove field"
          className="absolute -top-3 -right-3 w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-full
                     hidden group-hover:flex items-center justify-center transition-colors shadow-md"
        >
          <BinIcon className="w-2.5 h-2.5" />
        </button>
      </div>
    </div>
  );
}

// ─── Main DocumentSigner ──────────────────────────────────────────────────────
function DocumentSigner() {
  const { state } = useLocation();
  const navigate  = useNavigate();

  useBlockBackNavigation(true);

  const [signatureData, setSignatureData] = useState(state?.signatureData ?? null);
  const [initialsData,  setInitialsData]  = useState(state?.initialsData  ?? null);
  const [stampData,     setStampData]     = useState(state?.stampData?.data ?? null);
  const fullName = state?.fullName || state?.signatureData?.fullName || "";

  const [pdfFile,     setPdfFile]     = useState(null);
  const [pdfFileName, setPdfFileName] = useState("document.pdf");
  const [numPages,    setNumPages]    = useState(null);
  const [pdfLoading,  setPdfLoading]  = useState(false);
  const pageHeightsPx = useRef([]);
  const pageWidthPx   = useRef(612);

  const [userId,       setUserId]       = useState(null);
  const [documentId,   setDocumentId]   = useState(state?.document?.id || null);
  const [uploadStatus, setUploadStatus] = useState(null);

  const [placedFields, setPlacedFields] = useState([]);

  const [showModal,      setShowModal]      = useState(false);
  const [modalTarget,    setModalTarget]    = useState(null);
  const [showStampModal, setShowStampModal] = useState(false);

  const [dragType, setDragType] = useState(null);
  const pdfAreaRef = useRef(null);

  const [isSaving,     setIsSaving]     = useState(false);
  const [savedUrl,     setSavedUrl]     = useState(null);
  const [previewModal, setPreviewModal] = useState(null);
  const [saveFileName, setSaveFileName] = useState("");

  // Get current user
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) setUserId(data.user.id);
    });
  }, []);

  // Auto-load PDF from Supabase if coming from OnlyMeSign with a document
  useEffect(() => {
    const doc = state?.document;
    if (!doc?.file_path) return;
    setPdfLoading(true);
    setPdfFileName(doc.file_name || "document.pdf");
    supabase.storage
      .from("documents")
      .createSignedUrl(doc.file_path, 3600)
      .then(({ data, error }) => {
        if (error) { console.error("Failed to load PDF:", error.message); setUploadStatus("error"); }
        else if (data?.signedUrl) { setPdfFile(data.signedUrl); setUploadStatus("done"); }
      })
      .finally(() => setPdfLoading(false));
  }, [state?.document]);

  const deletePreviousDocument = async () => {
    const prevDoc = state?.document;
    if (documentId) await supabase.from("documents").delete().eq("id", documentId);
    if (prevDoc?.file_path) await supabase.storage.from("documents").remove([prevDoc.file_path]);
    setDocumentId(null);
    setPlacedFields([]);
    setUploadStatus(null);
    setSavedUrl(null);
  };

  const uploadOriginalToSupabase = async (file) => {
    setUploadStatus("uploading");
    try {
      const uid  = userId || "anonymous";
      const path = `${uid}/originals/${Date.now()}_${file.name}`;
      const { error: storageErr } = await supabase.storage
        .from("documents").upload(path, file, { contentType: "application/pdf", upsert: false });
      if (storageErr) throw storageErr;
      const { data: docRow, error: dbErr } = await supabase
        .from("documents")
        .insert({ user_id: userId || null, file_name: file.name, file_path: path,
                  signed_url: null, file_size: file.size, signature_status: "pending" })
        .select("id").single();
      if (dbErr) throw dbErr;
      setDocumentId(docRow.id);
      setUploadStatus("done");
    } catch (err) {
      console.error("Upload failed:", err.message);
      setUploadStatus("error");
    }
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (pdfFile) await deletePreviousDocument();
    const objectUrl = URL.createObjectURL(file);
    setPdfFile(objectUrl);
    setPdfFileName(file.name);
    setNumPages(null);
    uploadOriginalToSupabase(file);
  };

  const handleClickPlace = (type) => {
    const area = pdfAreaRef.current;
    if (!area) return;
    const rect = area.getBoundingClientRect();
    setPlacedFields((prev) => [...prev, {
      id: Date.now(), type, x: rect.width / 2 - 60, y: 120, value: "", customValue: undefined,
    }]);
  };

  const handleDragStart = (e, type) => { setDragType(type); e.dataTransfer.effectAllowed = "copy"; };

  const handleDrop = (e) => {
    e.preventDefault();
    if (!dragType || !pdfAreaRef.current) return;
    const rect = pdfAreaRef.current.getBoundingClientRect();
    setPlacedFields((prev) => [...prev, {
      id: Date.now(), type: dragType,
      x: e.clientX - rect.left - 60,
      y: e.clientY - rect.top  - 16,
      value: "", customValue: undefined,
    }]);
    setDragType(null);
  };

  const handleFieldMove = (id, clientX, clientY, offset) => {
    const rect = pdfAreaRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPlacedFields((prev) =>
      prev.map((f) => f.id === id
        ? { ...f, x: clientX - rect.left - offset.x, y: clientY - rect.top - offset.y }
        : f)
    );
  };

  const handleDeleteField = (id) => setPlacedFields((prev) => prev.filter((f) => f.id !== id));
  const handleFieldUpdate = (id, value) =>
    setPlacedFields((prev) => prev.map((f) => f.id === id ? { ...f, customValue: value } : f));

  const handleModalSave = (data) => {
    if (modalTarget === "signature") setSignatureData({ ...data, section: "signature" });
    else setInitialsData({ ...data, section: "initials" });
    setShowModal(false);
    setModalTarget(null);
  };

  const handleSign = useCallback(async () => {
    if (!pdfFile) return alert("Please upload a PDF first.");
    setIsSaving(true);
    try {
      const finalName = (saveFileName.trim() || `signed_${pdfFileName}`)
        .replace(/\.pdf$/i, "") + ".pdf";

      const { signedPdfBytes, signedUrl, previewUrl } = await saveSignedPDF({
        pdfUrl: pdfFile, fields: placedFields, signatureData, initialsData,
        stampData, fullName, documentId, userId,
        originalFileName: pdfFileName,
        saveFileName: finalName,
        pageHeightsPx: pageHeightsPx.current,
        pageWidthPx: pageWidthPx.current,
      });
      if (signedUrl) setSavedUrl(signedUrl);
      setPreviewModal({ url: previewUrl, name: finalName, bytes: signedPdfBytes });
    } catch (err) {
      console.error("Sign error:", err);
      alert("Failed to sign PDF. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }, [pdfFile, placedFields, signatureData, initialsData, stampData, fullName, documentId, userId, pdfFileName, saveFileName]);

  return (
    <div className="flex h-screen bg-white overflow-hidden">

      {/* ── LEFT: PDF Viewer ── */}
      <div className="flex flex-col flex-1 overflow-hidden">

        {/* Top bar */}
        <div className="flex items-center gap-3 px-4 py-2 border-b border-gray-200 bg-white z-10 flex-wrap">
          {pdfLoading ? (
            <span className="text-sm text-blue-500 flex items-center gap-2">
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
              Loading PDF…
            </span>
          ) : !pdfFile ? (
            <label className="cursor-pointer px-4 py-1.5 bg-red-600 text-white text-sm font-medium
                              rounded-lg hover:bg-red-700 transition-colors">
              Upload PDF
              <input type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} />
            </label>
          ) : (
            <>
              {numPages && (
                <span className="text-sm text-gray-500 border border-gray-200 rounded px-2 py-0.5">
                  {numPages} {numPages === 1 ? "page" : "pages"}
                </span>
              )}
              <span className="text-sm text-gray-500 border border-gray-200 rounded px-2 py-0.5 max-w-[200px] truncate">
                {pdfFileName}
              </span>
              <label className="cursor-pointer px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-600
                                text-xs font-medium rounded-lg border border-gray-300 transition-colors flex items-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" viewBox="0 0 24 24"
                  fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                Change PDF
                <input type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} />
              </label>
              {uploadStatus === "uploading" && (
                <span className="text-xs text-blue-500 flex items-center gap-1">
                  <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                  Saving to cloud…
                </span>
              )}
              {uploadStatus === "done"  && <span className="text-xs text-green-500">✓ Saved</span>}
              {uploadStatus === "error" && <span className="text-xs text-red-400">⚠ Upload failed</span>}
            </>
          )}
          {pdfFile && (
            <div className="flex items-center gap-1 ml-auto">
              <span className="text-xs text-gray-400">Save as:</span>
              <input
                type="text"
                value={saveFileName}
                onChange={(e) => setSaveFileName(e.target.value)}
                placeholder={`signed_${pdfFileName}`}
                className="text-xs border border-gray-200 rounded px-2 py-1 w-48 outline-none focus:border-blue-400 text-gray-700"
              />
              <span className="text-xs text-gray-400">.pdf</span>
            </div>
          )}
          {savedUrl && (
            <a href={savedUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 underline">
              View signed PDF ↗
            </a>
          )}
        </div>

        {/* PDF canvas */}
        <div className="flex-1 overflow-auto bg-gray-300 flex justify-center py-6">
          {pdfLoading ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-3">
              <svg className="animate-spin w-10 h-10" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
              <p className="text-sm">Loading your document…</p>
            </div>
          ) : !pdfFile ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-3">
              <span className="text-6xl">📄</span>
              <p className="text-sm">Upload a PDF to start signing</p>
              <label className="cursor-pointer px-4 py-2 bg-red-600 text-white text-sm font-medium
                                rounded-lg hover:bg-red-700 transition-colors">
                Choose PDF
                <input type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} />
              </label>
            </div>
          ) : (
            <Document
              file={pdfFile}
              onLoadSuccess={({ numPages }) => setNumPages(numPages)}
              className="block"
            >
              <div
                ref={pdfAreaRef}
                className="relative"
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
              >
                {Array.from({ length: numPages || 0 }, (_, i) => (
                  <div key={i + 1} className="mb-4 shadow-2xl relative">
                    <Page
                      pageNumber={i + 1}
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                      onRenderSuccess={(page) => {
                        pageHeightsPx.current[i] = page.height;
                        if (i === 0) pageWidthPx.current = page.width;
                      }}
                    />
                  </div>
                ))}
                {placedFields.map((field) => (
                  <PlacedField
                    key={field.id}
                    field={field}
                    signatureData={signatureData}
                    initialsData={initialsData}
                    stampData={stampData}
                    fullName={fullName}
                    onMove={handleFieldMove}
                    onDelete={handleDeleteField}
                    onUpdate={handleFieldUpdate}
                  />
                ))}
              </div>
            </Document>
          )}
        </div>
      </div>

      {/* ── RIGHT: Signing Options Panel ── */}
      <SigningOptionsPanel
        signatureData={signatureData}
        initialsData={initialsData}
        stampData={stampData}
        onDragStart={handleDragStart}
        onClickPlace={handleClickPlace}
        onEditSignature={() => { setModalTarget("signature"); setShowModal(true); }}
        onEditInitials={() =>  { setModalTarget("initials");  setShowModal(true); }}
        onUploadStamp={() => setShowStampModal(true)}
        onSign={handleSign}
        isSaving={isSaving}
      />

      {/* ── Signature / Initials Modal ── */}
      {showModal && (
        <SignatureModal
          onSave={handleModalSave}
          onClose={() => { setShowModal(false); setModalTarget(null); }}
          mode={modalTarget}
          initialData={modalTarget === "signature" ? signatureData : initialsData}
        />
      )}

      {/* ── Company Stamp Modal ── */}
      {showStampModal && (
        <StampUploadModal
          onSave={(dataUrl) => setStampData(dataUrl)}
          onClose={() => setShowStampModal(false)}
        />
      )}

      {/* ── Signed PDF Preview Modal ── */}
      {previewModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 flex-shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-lg">📄</span>
                <span className="font-medium text-gray-800 text-sm truncate max-w-xs">{previewModal.name}</span>
                <span className="text-xs text-green-600 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                  ✓ Signed
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const a = document.createElement("a");
                    a.href = previewModal.url;
                    a.download = previewModal.name;
                    a.click();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700
                             text-white text-xs font-medium rounded-lg transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7 10 12 15 17 10"/>
                    <line x1="12" y1="15" x2="12" y2="3"/>
                  </svg>
                  Download
                </button>
                <button
                  onClick={() => setPreviewModal(null)}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100
                             text-gray-400 hover:text-gray-600 text-lg transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>
            <iframe src={previewModal.url} className="flex-1 w-full" title={previewModal.name} />
          </div>
        </div>
      )}
    </div>
  );
}

export default DocumentSigner;