// src/pages/OnlyMeSign.jsx
import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import useBlockBackNavigation from "../hooks/blockBackNavigation";
import SignatureToolbar from "../components/signer/SignatureToolbar";
import NameFields from "../components/NameFields";
import FontSelector, { FONT_OPTIONS } from "../components/FontSelector";
import DrawSignature from "../components/DrawSignature";
import UploadSignature from "../components/UploadSignature";
import ColorPicker from "../components/ColorPicker";
import AvatarBox from "../components/AvatarBox";

function OnlyMeSign() {
  useBlockBackNavigation(true);
  const navigate = useNavigate();
  const { state } = useLocation();
  const incomingDocument = state?.document ?? null; // passed from Dashboard/SignMultiple

  const [activeTab, setActiveTab]         = useState("type");
  const [activeSection, setActiveSection] = useState("signature");

  const [fullName, setFullName]   = useState("");
  const [initials, setInitials]   = useState("");
  const [color, setColor]         = useState("#000000");
  const [selectedFont, setSelectedFont]           = useState("font1");
  const [drawnSignature, setDrawnSignature]       = useState(null);
  const [uploadedSignature, setUploadedSignature] = useState(null);
  const [errorName, setErrorName] = useState(false);

  const sectionTabs = [
    { id: "signature", label: "Signature",     icon: "✒️" },
    { id: "initials",  label: "Initials",       icon: "AC", isText: true },
    { id: "stamp",     label: "Company Stamp",  icon: "🔏" },
  ];

  
  const buildData = (section) => {
    if (activeTab === "type") {
      const fontFamily =
        FONT_OPTIONS.find((f) => f.id === selectedFont)?.family ||
        FONT_OPTIONS[0].family;
      return {
        type: "typed",
        fullName,
        initials,
        font: selectedFont,
        fontFamily,
        color,
        section,
      };
    }
 
  };


  const handleApply = () => {
    // Validate: name is required for typed signature/initials
    if (activeSection !== "stamp" && activeTab === "type" && !fullName.trim()) {
      setErrorName(true);
      return;
    }

    const signatureData = activeSection === "signature" ? buildData("signature") : null;
    const initialsData  = activeSection === "initials"  ? buildData("initials")  : null;
    const stampData     = activeSection === "stamp"     ? buildData("stamp")     : null;

    navigate("/document-signer", {
      state: {
        fullName,
        initials,
        signatureData,
        initialsData,
        stampData,
        document: incomingDocument, // carry through the document from Dashboard or SignMultiple
      },
    });
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden">

        {/* ── HEADER ── */}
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

        {/* ── SECTION TABS (Signature / Initials / Company Stamp) ── */}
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
                  <span className="text-blue-500 font-bold font-serif italic">{tab.icon}</span>
                ) : (
                  <span>{tab.icon}</span>
                )}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── BODY ── */}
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
                      activeSection === "initials"
                        ? "Upload initials"
                        : "Upload signature"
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

        {/* ── FOOTER ── */}
        <div className="px-8 pb-6 flex justify-end">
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

export default OnlyMeSign;