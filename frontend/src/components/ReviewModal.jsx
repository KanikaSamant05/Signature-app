// src/components/ReviewModal.jsx
import { useState } from "react";

export default function ReviewModal({ signers, fields, document, onBack, onSend }) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSend = async () => {
    setIsSubmitting(true);
    await onSend(signers, fields, document);
    setIsSubmitting(false);
  };

  const getFieldLabel = (type) => {
    const labels = {
      signature: "✏️ Signature",
      initials: "ℑ Initials",
      date: "📅 Date",
      text: "📝 Text",
    };
    return labels[type] || type;
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">Review & Send</h2>
          <p className="text-sm text-gray-500 mt-1">{document.file_name}</p>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {/* Signers Section */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Signers ({signers.length})</h3>
            <div className="space-y-3">
              {signers.map((signer, idx) => {
                const colors = [
                  "bg-blue-100 border-blue-300",
                  "bg-red-100 border-red-300",
                  "bg-green-100 border-green-300",
                  "bg-purple-100 border-purple-300",
                  "bg-yellow-100 border-yellow-300",
                ];
                const color = colors[idx % colors.length];

                return (
                  <div
                    key={idx}
                    className={`border-2 rounded-lg px-4 py-3 flex items-center gap-3 ${color}`}
                  >
                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center font-bold text-sm">
                      {idx + 1}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">{signer.name}</p>
                      <p className="text-sm text-gray-600">{signer.email}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Fields Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Fields ({fields.length})</h3>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <div className="space-y-2">
                {fields.map((field) => (
                  <div key={field.id} className="flex items-center justify-between py-2 px-3 bg-white rounded border border-gray-200">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {getFieldLabel(field.type)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {signers[field.signerIndex].name} • Page {field.page + 1}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-end gap-3">
          <button
            onClick={onBack}
            disabled={isSubmitting}
            className="px-6 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
          >
            Back
          </button>
          <button
            onClick={handleSend}
            disabled={isSubmitting}
            className="px-6 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Sending...
              </>
            ) : (
              "Send Requests"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}