// src/components/ColorPicker.jsx

const COLORS = ["#000000", "#e53e3e", "#3182ce", "#38a169"];

function ColorPicker({ color, setColor }) {
  return (
    <div className="flex items-center gap-3 mt-3">
      <span className="text-sm font-medium text-gray-600">Color:</span>
      <div className="flex gap-2">
        {COLORS.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            title={c}
            className={`w-6 h-6 rounded-full transition-all border-2 ${
              color === c ? "scale-110 border-gray-400" : "border-transparent hover:scale-105"
            }`}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
    </div>
  );
}

export default ColorPicker;