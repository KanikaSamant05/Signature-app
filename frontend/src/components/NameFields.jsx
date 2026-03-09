// src/components/NameFields.jsx

function NameFields({ fullName, setFullName, initials, setInitials, errorName, setErrorName }) {
  const handleNameChange = (e) => {
    const value = e.target.value;
    setFullName(value);
    if (errorName) setErrorName(false);

    // Auto-generate initials: first letter of each word, max 3
    const generated = value
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word[0].toUpperCase())
      .slice(0, 3)
      .join("");
    setInitials(generated);
  };

  return (
    <>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-semibold text-gray-700">Full name:</label>
        <input
          type="text"
          placeholder="Your name"
          value={fullName}
          onChange={handleNameChange}
          className={`border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
            errorName ? "border-red-500 ring-1 ring-red-400" : "border-gray-300"
          }`}
        />
        {errorName && <p className="text-xs text-red-500">Full name is required</p>}
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-semibold text-gray-700">Initials:</label>
        <input
          type="text"
          placeholder="Your initials"
          value={initials}
          onChange={(e) => setInitials(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>
    </>
  );
}

export default NameFields;