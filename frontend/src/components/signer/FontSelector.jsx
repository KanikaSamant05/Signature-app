// src/components/FontSelector.jsx
// Displays a list of font preview options the user can select from

const FONTS = [
  { id: "font1", family: "'Dancing Script', cursive", label: "Dancing Script" },
  { id: "font2", family: "'Pacifico', cursive", label: "Pacifico" },
  { id: "font3", family: "'Caveat', cursive", label: "Caveat" },
  { id: "font4", family: "'Sacramento', cursive", label: "Sacramento" },
];

function FontSelector({ fullName, initials, color, selectedFont, setSelectedFont, mode }) {
  const displayText = mode === "initials" ? (initials || "AC") : (fullName || "Your Signature");

  return (
    <div className="flex flex-col gap-2 overflow-y-auto max-h-52 pr-1">
      {/* Load Google Fonts */}
      <link
        href="https://fonts.googleapis.com/css2?family=Dancing+Script&family=Pacifico&family=Caveat&family=Sacramento&display=swap"
        rel="stylesheet"
      />

      {FONTS.map((font) => (
        <label
          key={font.id}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${
            selectedFont === font.id
              ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-300"
              : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
          }`}
        >
          <input
            type="radio"
            name="font"
            value={font.id}
            checked={selectedFont === font.id}
            onChange={() => setSelectedFont(font.id)}
            className="accent-indigo-600"
          />
          <span
            style={{ fontFamily: font.family, color, fontSize: "1.4rem", lineHeight: 1.2 }}
          >
            {displayText}
          </span>
        </label>
      ))}
    </div>
  );
}

export default FontSelector;