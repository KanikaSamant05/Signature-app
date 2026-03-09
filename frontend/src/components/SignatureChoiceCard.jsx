// src/components/SignatureChoiceCard.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import useBlockBackNavigation from "../hooks/blockBackNavigation";
import SignatureModal from "./signer/SignatureModal";

function SignatureChoiceCard({ document, onClose }) {
  const navigate = useNavigate();
  const [showSignatureModal, setShowSignatureModal] = useState(false);

  useBlockBackNavigation(true);

  const handleClose = () => onClose();

  const handlePreview = async () => {
    if (!document?.file_path) {
      console.error("Document not ready for preview");
      return;
    }
    const { data, error } = await supabase.storage
      .from("documents")
      .createSignedUrl(document.file_path, 60);

    if (!error && data?.signedUrl) {
      window.open(data.signedUrl, "_blank");
    }
  };

  const handleSignatureApply = (signatureData) => {
    setShowSignatureModal(false);
    navigate("/document-signer", {
      state: { signatureData, document },
    });
  };

  return (
    <>
      {/* CHOICE CARD MODAL */}
      <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
        <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl p-8 relative">

          {/* CLOSE */}
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer text-lg"
          >
            ✕
          </button>

          <h2 className="text-2xl font-bold mb-2">Who will sign this document?</h2>

          <p className="text-gray-500 mb-4">
            Uploaded document:{" "}
            <span className="font-medium">{document?.file_name}</span>
          </p>

          {/* Preview */}
          <button
            onClick={handlePreview}
            className="mb-6 bg-gray-700 text-white px-4 py-2 rounded-lg cursor-pointer hover:bg-gray-800 transition-colors text-sm"
          >
            Preview PDF
          </button>

          <div className="flex gap-6">

            {/* Only Me */}
            <div className="flex-1 border rounded-xl p-6 text-center hover:border-indigo-300 transition-colors">
              <h3 className="text-lg font-semibold mb-2">Only me</h3>
              <p className="text-sm text-gray-500 mb-4">Sign this document yourself</p>
              <button
                onClick={() => setShowSignatureModal(true)}
                className="w-full bg-indigo-600 text-white py-2 rounded-lg cursor-pointer hover:bg-indigo-700 transition-colors"
              >
                Continue
              </button>
            </div>

            {/* Several People */}
            <div className="flex-1 border rounded-xl p-6 text-center hover:border-gray-400 transition-colors">
              <h3 className="text-lg font-semibold mb-2">Several people</h3>
              <p className="text-sm text-gray-500 mb-4">Invite others to sign</p>
              <button
                onClick={() => navigate("/sign-multiple", { state: { document } })}
                className="w-full bg-gray-800 text-white py-2 rounded-lg cursor-pointer hover:bg-gray-900 transition-colors"
              >
                Continue
              </button>
            </div>

          </div>
        </div>
      </div>

      {/* SIGNATURE MODAL — opens when "Only me" is clicked */}
      {showSignatureModal && (
        <SignatureModal
          onApply={handleSignatureApply}
          onClose={() => setShowSignatureModal(false)}
        />
      )}
    </>
  );
}

export default SignatureChoiceCard;