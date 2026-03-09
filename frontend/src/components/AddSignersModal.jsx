// src/components/AddSignersModal.jsx
import { useState } from "react";

export default function AddSignersModal({ document, onNext, onCancel }) {
  const [signers, setSigners] = useState([{ id: 1, name: "", email: "" }]);
  const [error, setError] = useState("");
  const [nextId, setNextId] = useState(2);

  const addSigner = () => {
    setSigners([...signers, { id: nextId, name: "", email: "" }]);
    setNextId(nextId + 1);
  };

  const removeSigner = (id) => {
    if (signers.length > 1) {
      setSigners(signers.filter(s => s.id !== id));
    }
  };

  const updateSigner = (id, field, value) => {
    setSigners(signers.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const handleNext = () => {
    setError("");
    
    // Validation
    if (signers.some(s => !s.name.trim())) {
      setError("All signers must have a name");
      return;
    }
    
    if (signers.some(s => !s.email.trim())) {
      setError("All signers must have an email");
      return;
    }

    if (signers.some(s => !s.email.includes("@"))) {
      setError("Please enter valid email addresses");
      return;
    }

    // Remove id field for database
    const cleanSigners = signers.map(({ name, email }) => ({ name, email }));
    onNext(cleanSigners);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">Add Signers</h2>
          <p className="text-sm text-gray-500 mt-1">{document.file_name}</p>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="space-y-3">
            {signers.map((signer, idx) => (
              <div key={signer.id} className="flex gap-3 items-start">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Signer {idx + 1} Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., John Doe"
                    value={signer.name}
                    onChange={(e) => updateSigner(signer.id, "name", e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="e.g., john@example.com"
                    value={signer.email}
                    onChange={(e) => updateSigner(signer.id, "email", e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                  />
                </div>
                {signers.length > 1 && (
                  <button
                    onClick={() => removeSigner(signer.id)}
                    className="mt-6 px-4 py-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>

          {error && (
            <div className="mt-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-8 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
          <button
            onClick={addSigner}
            className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
          >
            + Add Another Signer
          </button>
          
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="px-6 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleNext}
              className="px-6 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
            >
              Next: Place Fields →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}