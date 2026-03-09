import { useState, useEffect } from "react";

function UploadBox({ handleUpload, progress, uploading, uploadError, resetTrigger }) {
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState("");

  // ✅ Reset file name after upload finishes
  useEffect(() => {
    if (!uploading && progress === 0) {
      setFileName("");
    }
  }, [uploading, progress]);
  useEffect(() => {
  setFileName("");
}, [resetTrigger]);

  const validateAndUpload = (file) => {
    if (!file) return;

    if (file.type !== "application/pdf") {
      alert("Only PDF files are allowed.");
      return;
    }

    setFileName(file.name);
    handleUpload(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!uploading) setDragActive(true);
  };

  const handleDragLeave = () => {
    setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);

    if (uploading) return;

    const file = e.dataTransfer.files[0];
    validateAndUpload(file);
  };

  const handleFileChange = (e) => {
    if (uploading) return;
    const file = e.target.files[0];
    validateAndUpload(file);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${
        dragActive
          ? "border-indigo-600 bg-indigo-50"
          : "border-gray-300 bg-white"
      } ${uploading ? "opacity-80 cursor-not-allowed" : ""}`}
    >
      <p className="mb-3 text-gray-600 font-medium">
        Drag & Drop your PDF here
      </p>

      {/* Divider */}
      <div className="flex items-center justify-center my-4">
        <div className="flex-grow h-px bg-gray-300"></div>
        <span className="px-3 text-gray-400 text-sm">OR</span>
        <div className="flex-grow h-px bg-gray-300"></div>
      </div>

      {/* Upload Button */}
      <div className="flex justify-center">
        <label
          className={`px-5 py-2 rounded-lg text-white transition ${
            uploading
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
          }`}
        >
          {uploading ? "Uploading..." : "Choose file"}
          <input
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            className="hidden"
            disabled={uploading}
          />
        </label>
      </div>

      {/* File Name */}
      {fileName && (
        <p className="mt-3 text-sm text-gray-500">
          Document: {fileName}
        </p>
      )}

      {/* ✅ Single Progress Bar (Improved) */}
      {uploading && (
        <div className="mt-6 w-full">
          <div className="relative w-full bg-gray-200 rounded-full h-5 overflow-hidden">
            <div
              className="bg-indigo-600 h-5 rounded-full transition-all duration-300 flex items-center justify-center text-white text-xs font-semibold"
              style={{ width: `${progress}%` }}
            >
              {progress}%
            </div>
          </div>
        </div>
      )}

      {/* Success Message */}
      {!uploading && progress === 100 && (
        <p className="mt-4 text-green-600 font-semibold">
          Upload Complete ✅
        </p>
      )}

      {/* Error Message */}
      {uploadError && (
        <p className="mt-4 text-red-600 text-sm">
          {uploadError}
        </p>
      )}
    </div>
  );
}

export default UploadBox;