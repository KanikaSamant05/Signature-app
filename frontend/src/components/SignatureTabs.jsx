// src/components/SignatureTabs.jsx
// Kept for backward compatibility with OnlyMeSign page

function SignatureTabs({ activeTab, setActiveTab }) {
  const tabs = [
    { id: "type", label: "Type" },
    { id: "draw", label: "Draw" },
    { id: "upload", label: "Upload" },
  ];

  return (
    <div className="flex border-b border-gray-200 mt-4">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`px-5 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
            activeTab === tab.id
              ? "border-indigo-500 text-indigo-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export default SignatureTabs;