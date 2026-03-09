// src/components/FontSelector.jsx

import { useEffect } from "react";

export const FONT_OPTIONS = [
  { id: "font1", family: "'Dancing Script', cursive", label: "Dancing Script" },
  { id: "font2", family: "'Pacifico', cursive", label: "Pacifico" },
  { id: "font3", family: "'Caveat', cursive", label: "Caveat" },
  { id: "font4", family: "'Sacramento', cursive", label: "Sacramento" },
];

function FontSelector({ fullName, initials, color, selectedFont, setSelectedFont, mode }) {
  const displayText =
    mode === "initials"
      ? initials || "AC"
      : fullName || "Your Signature";

  // Inject Google Fonts once
  useEffect(() => {
    const id = "google-sig-fonts";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=Dancing+Script&family=Pacifico&family=Caveat&family=Sacramento&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  return (
    <div className="flex flex-col gap-2 overflow-y-auto max-h-52 pr-1">
      {FONT_OPTIONS.map((font) => {
        const isSelected = selectedFont === font.id;
        return (
          <button
            key={font.id}
            type="button"
            onClick={() => setSelectedFont(font.id)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 cursor-pointer transition-all text-left w-full ${
              isSelected
                ? "border-blue-500 bg-blue-50 shadow-sm"
                : "border-gray-200 hover:border-blue-300 hover:bg-gray-50"
            }`}
          >
            {/* Selection dot */}
            <span
              className={`w-4 h-4 rounded-full border-2 flex-shrink-0 transition-all ${
                isSelected ? "border-blue-500 bg-blue-500" : "border-gray-300"
              }`}
            />
            <span
              style={{
                fontFamily: font.family,
                color,
                fontSize: "1.5rem",
                lineHeight: 1.2,
              }}
            >
              {displayText}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default FontSelector;