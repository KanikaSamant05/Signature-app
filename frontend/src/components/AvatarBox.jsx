// src/components/AvatarBox.jsx

function AvatarBox() {
  return (
    <div className="w-14 h-14 rounded-full border-2 border-red-400 flex items-center justify-center text-gray-400 bg-gray-50 flex-shrink-0">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
      </svg>
    </div>
  );
}

export default AvatarBox;