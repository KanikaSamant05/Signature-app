// src/pages/Dashboard.jsx - COMPLETE VERSION
import { useContext, useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { AuthContext } from "../context/authContext";
import { uploadDoc } from "../utils/uploadDoc";
import UploadBox from "../components/uploadBox";
import SignatureChoiceCard from "../components/SignatureChoiceCard";

// ── Icons (outside component — never recreated) ───────────────────────────────
const PreviewIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;
const DownloadIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const DeleteIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>;
const FileIcon     = () => <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.5" className="w-5 h-5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>;
const ChevronIcon  = ({ open }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`w-4 h-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}><polyline points="6 9 12 15 18 9"/></svg>;
const RefreshIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36M20.49 15a9 9 0 0 1-14.85 3.36"/></svg>;

const SIGNER_COLORS = ["#3b82f6", "#ef4444", "#10b981", "#8b5cf6", "#f59e0b"];
const formatDate = (d) => d ? new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—";

// ── Solo doc table header ──────────────────────────────────────────────────────
const TableHeader = () => (
  <div className="grid grid-cols-12 gap-4 px-6 py-3 border-b border-gray-100 text-xs font-bold text-gray-400 uppercase tracking-wider">
    <div className="col-span-5">Document</div>
    <div className="col-span-2">Size</div>
    <div className="col-span-3">Date</div>
    <div className="col-span-2 text-right">Actions</div>
  </div>
);

// ── Solo doc row ────────────────────────────────────────────────────────────────
const DocRow = ({ id, name, size, date, filePath, badge, type, onPreview, onDownload, onDelete, onSignMultiple }) => {
  const formatSize = (b) => {
    if (!b) return "—";
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-gray-50 hover:bg-gray-50 transition-colors items-center group">
      <div className="col-span-5 flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center flex-shrink-0">
          <FileIcon />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-800 truncate">{name}</p>
          <div className="mt-0.5">{badge}</div>
        </div>
      </div>
      <div className="col-span-2 text-sm text-gray-500">{formatSize(size)}</div>
      <div className="col-span-3 text-sm text-gray-500">{formatDate(date)}</div>
      <div className="col-span-2 flex items-center justify-end gap-1.5">
        <button
          onClick={() => onPreview(filePath, name)}
          title="Preview"
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 text-gray-400 hover:text-blue-500 transition-all"
        >
          <PreviewIcon />
        </button>
        <button
          onClick={() => onDownload(filePath, name)}
          title="Download"
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:border-green-300 hover:bg-green-50 text-gray-400 hover:text-green-500 transition-all"
        >
          <DownloadIcon />
        </button>
        <button
          onClick={() => onDelete(id, filePath, name, type)}
          title="Delete"
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:border-red-300 hover:bg-red-50 text-gray-400 hover:text-red-500 transition-all"
        >
          <DeleteIcon />
        </button>
        {type === "solo" && onSignMultiple && (
          <button
            onClick={() => onSignMultiple(name, filePath)}
            title="Send to Multiple Signers"
            className="px-3 py-1.5 text-xs font-medium bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 rounded-lg transition-all opacity-0 group-hover:opacity-100"
          >
            📨 Send Multiple
          </button>
        )}
      </div>
    </div>
  );
};

// ── Expandable multi-request row ──────────────────────────────────────────────
function MultiRequestRow({ req, onPreview, onDownload, onDelete }) {
  const [expanded, setExpanded] = useState(false);

  const receivers      = req.receivers || [];
  const signerStatuses = req.signer_statuses || {};
  const signedCount    = Object.values(signerStatuses).filter(s => s?.signed).length;
  const totalCount     = receivers.length;
  const isComplete     = req.status === "completed";
  const pct            = totalCount ? (signedCount / totalCount) * 100 : 0;

  return (
    <div className="border-b border-gray-50 last:border-0">
      {/* Main row */}
      <div
        className="grid items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors cursor-pointer"
        style={{ gridTemplateColumns: "1fr 160px 120px 110px auto" }}
        onClick={() => setExpanded(p => !p)}
      >
        {/* Name + status pill */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center flex-shrink-0">
            <FileIcon />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-800 truncate">{req.document_name}</p>
            <div className="mt-0.5">
              {isComplete ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                  Completed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse inline-block" />
                  Pending · {signedCount}/{totalCount}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Signer avatar stack */}
        <div className="flex items-center">
          {receivers.slice(0, 5).map((r, i) => {
            const signed = signerStatuses[r.email?.toLowerCase()]?.signed;
            return (
              <div
                key={i}
                title={`${r.name} — ${signed ? "signed" : "pending"}`}
                className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold text-white border-2 border-white -ml-1 first:ml-0 transition-opacity"
                style={{ backgroundColor: SIGNER_COLORS[i % SIGNER_COLORS.length], opacity: signed ? 1 : 0.35 }}
              >
                {r.name?.[0]?.toUpperCase() || "?"}
              </div>
            );
          })}
          {receivers.length > 5 && (
            <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-[9px] font-bold text-gray-500 border-2 border-white -ml-1">
              +{receivers.length - 5}
            </div>
          )}
        </div>

        {/* Sent date */}
        <p className="text-sm text-gray-500">{formatDate(req.created_at)}</p>

        {/* Progress bar */}
        <div className="flex items-center gap-2">
          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${pct}%`, backgroundColor: isComplete ? "#10b981" : "#f59e0b" }}
            />
          </div>
          <span className="text-[10px] font-bold text-gray-500 flex-shrink-0 w-8 text-right">
            {signedCount}/{totalCount}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={e => {
              e.stopPropagation();
              onPreview(req.document_path, req.document_name);
            }}
            title="Preview"
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 text-gray-400 hover:text-blue-500 transition-all"
          >
            <PreviewIcon />
          </button>
          <button
            onClick={e => {
              e.stopPropagation();
              onDownload(req.document_path, req.document_name);
            }}
            title="Download"
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:border-green-300 hover:bg-green-50 text-gray-400 hover:text-green-500 transition-all"
          >
            <DownloadIcon />
          </button>
          <button
            onClick={e => {
              e.stopPropagation();
              onDelete(req.id, req.document_path, req.document_name, "multi");
            }}
            title="Delete"
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:border-red-300 hover:bg-red-50 text-gray-400 hover:text-red-500 transition-all"
          >
            <DeleteIcon />
          </button>
          <div className="w-6 flex items-center justify-center text-gray-400 ml-0.5">
            <ChevronIcon open={expanded} />
          </div>
        </div>
      </div>

      {/* Expanded signer detail panel */}
      {expanded && (
        <div className="px-6 pb-5 bg-gray-50 border-t border-gray-100">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pt-3 pb-2">
            Signing Progress
          </p>
          <div className="bg-white rounded-xl border border-gray-100 px-4 divide-y divide-gray-50">
            {receivers.map((r, i) => {
              const key    = r.email?.toLowerCase();
              const info   = signerStatuses[key] || {};
              const signed = info.signed === true;
              const color  = SIGNER_COLORS[i % SIGNER_COLORS.length];
              const initials = r.name
                ? r.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase()
                : String(i + 1);
              return (
                <div key={i} className="flex items-center gap-3 py-2.5">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
                    style={{ backgroundColor: color }}
                  >
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 truncate">{r.name}</p>
                    <p className="text-[10px] text-gray-400 truncate">{r.email}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    {signed ? (
                      <>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full">
                          ✓ Signed
                        </span>
                        {info.signed_at && (
                          <p className="text-[9px] text-gray-400 mt-0.5">{formatDate(info.signed_at)}</p>
                        )}
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-full">
                        ⏳ Waiting
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {isComplete && (
            <div className="mt-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-3">
              <span className="text-emerald-600 text-lg">🎉</span>
              <div>
                <p className="text-xs font-bold text-emerald-700">All signers have completed!</p>
                <p className="text-[10px] text-emerald-600">
                  Download the document above to save the fully signed copy.
                </p>
              </div>
            </div>
          )}
          {req.expires_at && (
            <p className="text-[10px] text-gray-400 mt-2">
              {new Date(req.expires_at) > new Date()
                ? `Expires: ${formatDate(req.expires_at)}`
                : "⚠️ This request has expired"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Multi requests table header with filter tabs ──────────────────────────────
const MultiTableHeader = ({ total, pending, completed, filter, onFilter }) => (
  <div className="px-6 py-3 border-b border-gray-100 flex items-center justify-between flex-wrap gap-2">
    <div
      className="grid gap-4 text-xs font-bold text-gray-400 uppercase tracking-wider flex-1 min-w-0"
      style={{ gridTemplateColumns: "1fr 160px 120px 110px auto" }}
    >
      <div>Document</div>
      <div>Signers</div>
      <div>Sent On</div>
      <div>Progress</div>
      <div />
    </div>
    <div className="flex items-center gap-1 flex-shrink-0">
      {[
        { key: "all", label: `All (${total})` },
        { key: "pending", label: `Pending (${pending})` },
        { key: "completed", label: `Done (${completed})` },
      ].map(({ key, label }) => (
        <button
          key={key}
          onClick={() => onFilter(key)}
          className="px-3 py-1 text-[10px] font-bold rounded-lg transition-all"
          style={{
            backgroundColor: filter === key ? "#ef4444" : "#f3f4f6",
            color: filter === key ? "#fff" : "#6b7280",
          }}
        >
          {label}
        </button>
      ))}
    </div>
  </div>
);

// ── Main Dashboard Component ───────────────────────────────────────────────────
function Dashboard() {
  const { user, loading } = useContext(AuthContext);
  const navigate = useNavigate();

  // State management
  const [profile, setProfile]                       = useState(null);
  const [uploading, setUploading]                   = useState(false);
  const [uploadError, setUploadError]               = useState("");
  const [uploadSuccess, setUploadSuccess]           = useState("");
  const [progress, setProgress]                     = useState(0);
  const [resetUploadBox, setResetUploadBox]         = useState(0);
  const [showSignaturePopup, setShowSignaturePopup] = useState(false);
  const [selectedDoc, setSelectedDoc]               = useState(null);
  const [signedDocs, setSignedDocs]                 = useState([]);
  const [fetchingDocs, setFetchingDocs]             = useState(true);
  const [multiRequests, setMultiRequests]           = useState([]);
  const [fetchingMulti, setFetchingMulti]           = useState(true);
  const [previewDoc, setPreviewDoc]                 = useState(null);
  const [deleteTarget, setDeleteTarget]             = useState(null);
  const [deleting, setDeleting]                     = useState(false);
  const [multiFilter, setMultiFilter]               = useState("all");
  const [deleteError, setDeleteError]               = useState("");

  // Effects
  useEffect(() => {
    if (!user) return;
    fetchProfile();
    fetchSignedDocs();
    fetchMultiRequests();
  }, [user]);

  // ── Data fetching functions ────────────────────────────────────────────────
  const fetchProfile = async () => {
    try {
      const { data } = await supabase.from("users").select("name").eq("id", user.id).single();
      setProfile(data);
    } catch (err) {
      console.error("Error fetching profile:", err);
    }
  };

  const fetchSignedDocs = async () => {
    setFetchingDocs(true);
    try {
      const { data } = await supabase
        .from("documents")
        .select("*")
        .eq("user_id", user.id)
        .eq("signature_status", "signed")
        .order("created_at", { ascending: false });
      setSignedDocs(data || []);
    } catch (err) {
      console.error("Error fetching documents:", err);
    } finally {
      setFetchingDocs(false);
    }
  };

  const fetchMultiRequests = async () => {
    setFetchingMulti(true);
    try {
      const { data } = await supabase
        .from("signature_requests")
        .select("*")
        .eq("sender_id", user.id)
        .order("created_at", { ascending: false });
      setMultiRequests(data || []);
    } catch (err) {
      console.error("Error fetching multi requests:", err);
    } finally {
      setFetchingMulti(false);
    }
  };

  // ── Upload handler ──────────────────────────────────────────────────────────
  const handleUpload = async (file) => {
    setUploadError("");
    setUploadSuccess("");
    setUploading(true);
    setProgress(10);

    try {
      const interval = setInterval(() => setProgress(p => (p >= 90 ? 90 : p + 10)), 200);
      const uploadedDoc = await uploadDoc(file);
      clearInterval(interval);
      setProgress(100);
      setUploadSuccess("File uploaded successfully ✅");
      setSelectedDoc(uploadedDoc);
      setShowSignaturePopup(true);
      setTimeout(() => setUploadSuccess(""), 3000);
    } catch (err) {
      setUploadError(err.message || "Upload failed");
      console.error("Upload error:", err);
    } finally {
      setTimeout(() => {
        setUploading(false);
        setProgress(0);
      }, 800);
    }
  };

  // ── Preview URL helper ──────────────────────────────────────────────────────
  const getPreviewUrl = async (filePath) => {
    if (!filePath) return null;
    try {
      const { data, error } = await supabase.storage
        .from("documents")
        .createSignedUrl(filePath, 3600);
      if (error) {
        console.error("URL error:", error.message);
        return null;
      }
      return data?.signedUrl || null;
    } catch (err) {
      console.error("Error creating signed URL:", err);
      return null;
    }
  };

  // ── Preview handler ────────────────────────────────────────────────────────
  const handlePreview = useCallback(async (filePath, name) => {
    try {
      const url = await getPreviewUrl(filePath);
      if (url) {
        setPreviewDoc({ url, name });
      } else {
        alert("Could not load preview. Please try again.");
      }
    } catch (err) {
      console.error("Preview error:", err);
      alert("Error loading preview");
    }
  }, []);

  // ── Download handler ───────────────────────────────────────────────────────
  const handleDownload = useCallback(async (filePath, name) => {
    try {
      const url = await getPreviewUrl(filePath);
      if (!url) {
        alert("Could not generate download link.");
        return;
      }
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
    } catch (err) {
      console.error("Download error:", err);
      alert("Error downloading file");
    }
  }, []);

  // ── Delete confirmation handler ────────────────────────────────────────────
  const handleConfirmDelete = useCallback((id, filePath, name, type) => {
    setDeleteTarget({ id, filePath, name, type });
    setDeleteError("");
  }, []);

  // ── Sign multiple handler ──────────────────────────────────────────────────
  const handleSignMultiple = useCallback(
    async (fileName, filePath) => {
      try {
        const doc = signedDocs.find(d => d.file_name === fileName);
        if (doc) {
          navigate("/sign-multiple", { state: { document: doc } });
        } else {
          alert("Document not found");
        }
      } catch (err) {
        console.error("Error navigating to sign multiple:", err);
        alert("Error opening document");
      }
    },
    [signedDocs, navigate]
  );

  // ── Delete handler (FIXED - handles multi-signer properly) ──────────────────
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");

    const { id, filePath, type } = deleteTarget;

    try {
      if (type === "solo") {
        // Delete solo document
        if (filePath) {
          try {
            await supabase.storage.from("documents").remove([filePath]);
          } catch (storageErr) {
            console.warn("Storage deletion warning:", storageErr.message);
          }
        }
        const { error: dbErr } = await supabase.from("documents").delete().eq("id", id);
        if (dbErr) throw dbErr;
        fetchSignedDocs();
      } else {
        // ✅ Delete multi-signer request (PROPER HANDLING)
        // Step 1: Get the request to find document_path
        const { data: request, error: fetchErr } = await supabase
          .from("signature_requests")
          .select("document_path")
          .eq("id", id)
          .single();

        if (fetchErr) throw fetchErr;

        // Step 2: Delete the original PDF from storage
        if (request?.document_path) {
          try {
            await supabase.storage.from("documents").remove([request.document_path]);
          } catch (storageErr) {
            console.warn("Storage deletion warning for original:", storageErr.message);
          }
        }

        // Step 3: Find and delete any signed documents linked to this request
        const { data: linkedDocs, error: docsErr } = await supabase
          .from("documents")
          .select("file_path")
          .eq("signature_request_id", id);

        if (docsErr) console.warn("Error fetching linked docs:", docsErr.message);

        if (linkedDocs && linkedDocs.length > 0) {
          const pathsToDelete = linkedDocs.map(d => d.file_path).filter(Boolean);
          if (pathsToDelete.length > 0) {
            try {
              await supabase.storage.from("documents").remove(pathsToDelete);
            } catch (storageErr) {
              console.warn("Storage deletion warning for signed docs:", storageErr.message);
            }
          }
        }

        // Step 4: Delete the signature request record
        const { error: deleteErr } = await supabase.from("signature_requests").delete().eq("id", id);
        if (deleteErr) throw deleteErr;

        fetchMultiRequests();
      }

      setDeleting(false);
      setDeleteTarget(null);
    } catch (err) {
      console.error("Delete error:", err);
      setDeleteError(err.message || "Error deleting document");
      setDeleting(false);
    }
  };

  // ── Loading state ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="w-8 h-8 border-2 border-red-300 border-t-red-500 rounded-full animate-spin" />
      </div>
    );
  }

  // ── Filtered requests ──────────────────────────────────────────────────────
  const filteredRequests = multiRequests.filter(r => {
    if (multiFilter === "pending") return r.status !== "completed";
    if (multiFilter === "completed") return r.status === "completed";
    return true;
  });
  const pendingCount   = multiRequests.filter(r => r.status !== "completed").length;
  const completedCount = multiRequests.filter(r => r.status === "completed").length;

  const GreenBadge = (
    <span className="text-[10px] font-semibold text-green-600 bg-green-50 border border-green-200 px-1.5 py-0.5 rounded-full">
      ✓ Signed by me
    </span>
  );

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-100 p-6">
      {/* Welcome section */}
      <div className="bg-white p-6 rounded-xl shadow-sm mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome{profile?.name ? `, ${profile.name}` : ""}
            </h1>
            <p className="text-sm text-gray-400 mt-1">Upload and sign your documents below.</p>
          </div>
          <div className="text-4xl">📄</div>
        </div>
      </div>

      {/* Upload section */}
      <UploadBox
        handleUpload={handleUpload}
        uploading={uploading}
        progress={progress}
        uploadError={uploadError}
        resetTrigger={resetUploadBox}
      />
      {uploadSuccess && <p className="text-green-600 mt-3 text-sm font-medium">{uploadSuccess}</p>}

      {/* My Signed Documents Section */}
      <div className="mt-8 mb-2 flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-800">My Signed Documents</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">
            {signedDocs.length} document{signedDocs.length !== 1 ? "s" : ""}
          </span>
          <button
            onClick={fetchSignedDocs}
            title="Refresh"
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-200 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <RefreshIcon />
          </button>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-8">
        {fetchingDocs ? (
          <div className="flex items-center justify-center py-10">
            <div className="w-6 h-6 border-2 border-red-300 border-t-red-500 rounded-full animate-spin" />
          </div>
        ) : signedDocs.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-sm">
            <div className="text-3xl mb-2">📄</div>
            No signed documents yet.
          </div>
        ) : (
          <>
            <TableHeader />
            {signedDocs.map(doc => (
              <DocRow
                key={doc.id}
                id={doc.id}
                name={doc.file_name}
                size={doc.file_size}
                date={doc.created_at}
                filePath={doc.file_path}
                type="solo"
                badge={GreenBadge}
                onPreview={handlePreview}
                onDownload={handleDownload}
                onDelete={handleConfirmDelete}
                onSignMultiple={handleSignMultiple}
              />
            ))}
          </>
        )}
      </div>

      {/* Signature Requests Sent Section */}
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-800">Signature Requests Sent</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">
            {multiRequests.length} request{multiRequests.length !== 1 ? "s" : ""}
          </span>
          <button
            onClick={fetchMultiRequests}
            title="Refresh"
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-200 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <RefreshIcon />
          </button>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-8">
        {fetchingMulti ? (
          <div className="flex items-center justify-center py-10">
            <div className="w-6 h-6 border-2 border-red-300 border-t-red-500 rounded-full animate-spin" />
          </div>
        ) : multiRequests.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-sm">
            <div className="text-3xl mb-2">✍️</div>
            No signature requests sent yet.
            <br />
            Upload a document and click "📨 Send Multiple" to get started.
          </div>
        ) : (
          <>
            <MultiTableHeader
              total={multiRequests.length}
              pending={pendingCount}
              completed={completedCount}
              filter={multiFilter}
              onFilter={setMultiFilter}
            />
            {filteredRequests.length === 0 ? (
              <div className="py-8 text-center text-gray-400 text-sm">
                No {multiFilter} requests.
              </div>
            ) : (
              filteredRequests.map(req => (
                <MultiRequestRow
                  key={req.id}
                  req={req}
                  onPreview={handlePreview}
                  onDownload={handleDownload}
                  onDelete={handleConfirmDelete}
                />
              ))
            )}
          </>
        )}
      </div>

      {/* Signature choice popup */}
      {showSignaturePopup && (
        <SignatureChoiceCard
          document={selectedDoc}
          onClose={() => setShowSignaturePopup(false)}
          refreshDocuments={() => {
            fetchSignedDocs();
            fetchMultiRequests();
          }}
        />
      )}

      {/* Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 flex-shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-lg">📄</span>
                <span className="font-semibold text-gray-800 text-sm truncate max-w-xs">
                  {previewDoc.name}
                </span>
                <span className="text-xs text-green-600 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                  ✓ Signed
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const a = document.createElement("a");
                    a.href = previewDoc.url;
                    a.download = previewDoc.name;
                    a.click();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
                >
                  <DownloadIcon /> Download
                </button>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 text-lg cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
            <iframe
              src={previewDoc.url}
              className="flex-1 w-full"
              title={previewDoc.name}
              sandbox="allow-scripts allow-same-origin"
            />
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-sm text-center">
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500">
              <DeleteIcon />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Document?</h3>
            <p className="text-sm text-gray-500 mb-6">
              <span className="font-semibold text-gray-700">"{deleteTarget.name}"</span> will be
              permanently deleted and cannot be recovered.
            </p>
            {deleteError && (
              <div className="mb-4 px-4 py-2 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                {deleteError}
              </div>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 disabled:bg-red-300 text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"
              >
                {deleting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Deleting…
                  </>
                ) : (
                  "Delete"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;