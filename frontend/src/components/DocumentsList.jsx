// src/components/DocumentsList.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";

// ─── Icons ────────────────────────────────────────────────────────────────────
function TrashIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
      <path d="M10 11v6M14 11v6"/>
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  );
}

function PenIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9"/>
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
    </svg>
  );
}

function FileIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-red-400" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
      <polyline points="10 9 9 9 8 9"/>
    </svg>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const styles = {
    signed:  "bg-green-100 text-green-700 border-green-200",
    pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
    default: "bg-gray-100 text-gray-500 border-gray-200",
  };
  const labels = { signed: "✓ Signed", pending: "Pending" };
  const key = styles[status] ? status : "default";
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${styles[key]}`}>
      {labels[key] || status || "Uploaded"}
    </span>
  );
}

// ─── PDF Preview Modal ────────────────────────────────────────────────────────
function PreviewModal({ url, fileName, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <FileIcon />
            <span className="font-medium text-gray-800 text-sm truncate max-w-xs">{fileName}</span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={url}
              download={fileName}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700
                         text-white text-xs font-medium rounded-lg transition-colors"
            >
              <DownloadIcon /> Download
            </a>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100
                         text-gray-400 hover:text-gray-600 transition-colors text-lg"
            >
              ✕
            </button>
          </div>
        </div>
        {/* PDF iframe */}
        <iframe
          src={url}
          className="flex-1 w-full"
          title={fileName}
        />
      </div>
    </div>
  );
}

// ─── Single Document Row ──────────────────────────────────────────────────────
function DocumentRow({ doc, onDelete, onSign }) {
  const [loadingPreview,  setLoadingPreview]  = useState(false);
  const [loadingSignedPreview, setLoadingSignedPreview] = useState(false);
  const [previewUrl,  setPreviewUrl]  = useState(null);
  const [previewName, setPreviewName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isSigned = doc.signature_status === "signed";

  // Format file size
  const formatSize = (bytes) => {
    if (!bytes) return "";
    if (bytes < 1024)       return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Format date
  const formatDate = (ts) => {
    if (!ts) return "";
    return new Date(ts).toLocaleDateString("en-IN", {
      day: "numeric", month: "short", year: "numeric",
    });
  };

  // Get signed URL for original PDF
  const getSignedUrl = async () => {
    const { data, error } = await supabase.storage
      .from("documents")
      .createSignedUrl(doc.file_path, 3600);
    if (error) throw new Error(error.message);
    return data.signedUrl;
  };

  // Preview original PDF
  const handlePreview = async () => {
    setLoadingPreview(true);
    try {
      const url = await getSignedUrl();
      setPreviewName(doc.file_name);
      setPreviewUrl(url);
    } catch (err) {
      console.error("Preview failed:", err.message);
    } finally {
      setLoadingPreview(false);
    }
  };

  // Preview signed PDF
  const handlePreviewSigned = async () => {
    if (!doc.signed_url) return;
    setLoadingSignedPreview(true);
    try {
      setPreviewName(`signed_${doc.file_name}`);
      setPreviewUrl(doc.signed_url);
    } finally {
      setLoadingSignedPreview(false);
    }
  };

  // Download signed PDF
  const handleDownloadSigned = () => {
    if (!doc.signed_url) return;
    const a = document.createElement("a");
    a.href = doc.signed_url;
    a.download = `signed_${doc.file_name}`;
    a.click();
  };

  return (
    <>
      <div className="bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow">
        <div className="flex items-start gap-4">

          {/* File icon */}
          <div className="flex-shrink-0 w-12 h-12 bg-red-50 rounded-lg flex items-center justify-center">
            <FileIcon />
          </div>

          {/* File info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h3 className="font-semibold text-gray-800 text-sm truncate max-w-[260px]">
                {doc.file_name}
              </h3>
              <StatusBadge status={doc.signature_status} />
            </div>
            <p className="text-xs text-gray-400">
              {[formatSize(doc.file_size), formatDate(doc.created_at)].filter(Boolean).join(" · ")}
            </p>

            {/* Signed PDF actions (only when signed) */}
            {isSigned && doc.signed_url && (
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                <span className="text-xs text-gray-400">Signed PDF:</span>
                <button
                  onClick={handlePreviewSigned}
                  disabled={loadingSignedPreview}
                  className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700
                             font-medium transition-colors"
                >
                  <EyeIcon /> Preview
                </button>
                <span className="text-gray-300">|</span>
                <button
                  onClick={handleDownloadSigned}
                  className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700
                             font-medium transition-colors"
                >
                  <DownloadIcon /> Download
                </button>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 flex-shrink-0">

            {/* Preview original */}
            <button
              onClick={handlePreview}
              disabled={loadingPreview}
              title="Preview original PDF"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg
                         border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300
                         transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loadingPreview
                ? <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                : <EyeIcon />
              }
              Preview
            </button>

            {/* Sign button */}
            <button
              onClick={() => onSign(doc)}
              title="Sign this document"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg
                         bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
            >
              <PenIcon /> Sign
            </button>

            {/* Remove */}
            {confirmDelete ? (
              <div className="flex items-center gap-1">
                <span className="text-xs text-red-500">Sure?</span>
                <button
                  onClick={() => onDelete(doc.id, doc.file_path)}
                  className="px-2 py-1 bg-red-500 hover:bg-red-600 text-white text-xs rounded-lg transition-colors cursor-pointer"
                >
                  Yes
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs rounded-lg transition-colors cursor-pointer"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                title="Remove document"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg
                           border border-red-200 text-red-500 hover:bg-red-50 hover:border-red-300
                           transition-colors cursor-pointer"
              >
                <TrashIcon /> Remove
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Preview modal */}
      {previewUrl && (
        <PreviewModal
          url={previewUrl}
          fileName={previewName}
          onClose={() => { setPreviewUrl(null); setPreviewName(""); }}
        />
      )}
    </>
  );
}


export default function DocumentsList({ documents = [], handleDelete, openSignaturePopup }) {
  const navigate = useNavigate();

  const handleSign = (doc) => {
    // Go to OnlyMeSign with the document in state
    navigate("/sign-only-me", { state: { document: doc } });
  };

  if (documents.length === 0) {
    return (
      <div className="mt-6 flex flex-col items-center justify-center py-16 text-gray-400 gap-3
                      bg-white rounded-xl border border-dashed border-gray-300">
        <span className="text-5xl">📂</span>
        <p className="text-sm font-medium">No documents uploaded yet</p>
        <p className="text-xs">Upload a PDF above to get started</p>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold text-gray-700">
          Your Documents
          <span className="ml-2 text-sm font-normal text-gray-400">({documents.length})</span>
        </h2>
      </div>
      <div className="space-y-3">
        {documents.map((doc) => (
          <DocumentRow
            key={doc.id}
            doc={doc}
            onDelete={handleDelete}
            onSign={handleSign}
          />
        ))}
      </div>
    </div>
  );
}