// src/components/signer/SignatureModal.jsx
import { useState } from "react";
import SignatureToolbar from "./SignatureToolbar";
import NameFields from "../NameFields";
import FontSelector, { FONT_OPTIONS } from "../FontSelector"; 
import DrawSignature from "../DrawSignature";
import UploadSignature from "../UploadSignature";
import ColorPicker from "../ColorPicker";
import AvatarBox from "../AvatarBox";

// Accepts both onApply (old) and onSave (new from DocumentSigner) so both work
function SignatureModal({ onApply, onSave, onClose, mode, initialData }) {
  const [activeTab, setActiveTab] = useState(
    initialData?.type === "draw" ? "draw" : initialData?.type === "upload" ? "upload" : "type"
  );
  const [activeSection, setActiveSection] = useState(mode || "signature");

  const [fullName, setFullName]   = useState(initialData?.fullName || "");
  const [initials, setInitials]   = useState(initialData?.initials || "");
  const [color, setColor]         = useState(initialData?.color || "#000000");
  const [selectedFont, setSelectedFont]           = useState(initialData?.font || "font1");
  const [drawnSignature, setDrawnSignature]       = useState(initialData?.data || null);
  const [uploadedSignature, setUploadedSignature] = useState(initialData?.data || null);
  const [errorName, setErrorName] = useState(false);

  const sectionTabs = [
    { id: "signature", icon: "✒️",  label: "Signature" },
    { id: "initials",  icon: "AC",  label: "Initials", isText: true },
    { id: "stamp",     icon: "🔏",  label: "Company Stamp" },
  ];

  const handleApply = () => {
    if (activeSection !== "stamp" && activeTab === "type" && !fullName.trim()) {
      setErrorName(true);
      return;
    }

    let signatureData = null;

    if (activeTab === "type") {
      const fontFamily =
        FONT_OPTIONS.find((f) => f.id === selectedFont)?.family ||
        FONT_OPTIONS[0].family;
      signatureData = {
        type: "typed",
        fullName,
        initials,
        font: selectedFont,
        fontFamily,
        color,
        section: activeSection,
      };
    } else if (activeTab === "draw") {
      signatureData = { type: "draw", data: drawnSignature, section: activeSection };
    } else if (activeTab === "upload") {
      signatureData = { type: "upload", data: uploadedSignature, section: activeSection };
    }

    // Support both prop names — call whichever was passed
    if (typeof onSave === "function")  onSave(signatureData);
    if (typeof onApply === "function") onApply(signatureData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden">

        {/* HEADER */}
        <div className="px-8 pt-8 pb-4">
          <div className="flex items-start gap-6">
            <AvatarBox />
            <div className="flex-1 grid grid-cols-2 gap-4">
              <NameFields
                fullName={fullName}
                setFullName={setFullName}
                initials={initials}
                setInitials={setInitials}
                errorName={errorName}
                setErrorName={setErrorName}
              />
            </div>
          </div>
        </div>

        {/* SECTION TABS */}
        <div className="px-8">
          <div className="flex border-b border-gray-200">
            {sectionTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id)}
                className={`flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                  activeSection === tab.id
                    ? "border-red-500 text-red-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab.isText ? (
                  <span className="text-blue-500 font-bold font-serif italic text-base">{tab.icon}</span>
                ) : (
                  <span>{tab.icon}</span>
                )}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* BODY */}
        <div className="flex px-8 py-4 gap-4 min-h-[280px]">
          <SignatureToolbar activeTab={activeTab} setActiveTab={setActiveTab} />

          <div className="flex-1 flex flex-col">
            {activeSection === "stamp" ? (
              <UploadSignature
                setUploadedSignature={setUploadedSignature}
                label="Upload company stamp"
              />
            ) : (
              <>
                {activeTab === "type" && (
                  <FontSelector
                    fullName={activeSection === "initials" ? initials : fullName}
                    initials={initials}
                    color={color}
                    selectedFont={selectedFont}
                    setSelectedFont={setSelectedFont}
                    mode={activeSection}
                  />
                )}
                {activeTab === "draw" && (
                  <DrawSignature
                    setDrawnSignature={setDrawnSignature}
                    color={color}
                    placeholder={
                      activeSection === "initials"
                        ? "Draw your initials here"
                        : "Draw your signature here"
                    }
                  />
                )}
                {activeTab === "upload" && (
                  <UploadSignature
                    setUploadedSignature={setUploadedSignature}
                    label={
                      activeSection === "initials" ? "Upload initials" : "Upload signature"
                    }
                  />
                )}
              </>
            )}

            {activeTab !== "upload" && activeSection !== "stamp" && (
              <ColorPicker color={color} setColor={setColor} />
            )}
          </div>
        </div>

        {/* FOOTER */}
        <div className="px-8 pb-6 flex justify-end gap-3">
          {onClose && (
            <button
              onClick={onClose}
              className="px-6 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors text-sm font-medium"
            >
              Cancel
            </button>
          )}
          <button
            onClick={handleApply}
            className="px-8 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors text-sm"
          >
            Apply
          </button>
        </div>

      </div>
    </div>
  );
}

export default SignatureModal;