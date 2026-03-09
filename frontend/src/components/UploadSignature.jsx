// src/components/UploadSignature.jsx
import { useRef, useState } from "react";

function UploadSignature({ setUploadedSignature, label = "Upload signature" }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target.result);
      setUploadedSignature(e.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  return (
    <div
      className={`flex-1 flex flex-col items-center justify-center border-2 border-dashed rounded-xl transition-colors cursor-pointer min-h-[160px] ${
        isDragging ? "border-indigo-400 bg-indigo-50" : "border-gray-300 bg-gray-50 hover:border-gray-400"
      }`}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => !preview && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.svg"
        className="hidden"
        onChange={(e) => handleFile(e.target.files[0])}
      />

      {preview ? (
        <div className="flex flex-col items-center gap-2 p-4">
          <img src={preview} alt="Uploaded" className="max-h-28 object-contain" />
          <button
            onClick={(e) => { e.stopPropagation(); setPreview(null); setUploadedSignature(null); }}
            className="text-xs text-red-400 hover:text-red-600 underline"
          >
            Remove
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 text-center p-6">
          <button
            onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
            className="border border-red-500 text-red-600 text-sm font-medium px-4 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
          >
            {label}
          </button>
          <p className="text-gray-400 text-sm">or drop file here</p>
          <p className="text-gray-400 text-xs">
            Accepted formats: <strong>PNG</strong>, <strong>JPG</strong> and <strong>SVG</strong>
          </p>
        </div>
      )}
    </div>
  );
}

export default UploadSignature;