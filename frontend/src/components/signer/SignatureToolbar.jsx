// src/components/signer/SignatureToolbar.jsx

function SignatureToolbar({ activeTab, setActiveTab }) {
  const tools = [
    {
      id: "type",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M8 10h8M8 14h5" />
        </svg>
      ),
      title: "Type",
    },
  
  ];

  return (
    <div className="flex flex-col gap-1 bg-gray-50 rounded-xl p-2 w-12 items-center">
      {tools.map((tool) => (
        <button
          key={tool.id}
          title={tool.title}
          onClick={() => setActiveTab(tool.id)}
          className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all ${
            activeTab === tool.id
              ? "bg-white shadow text-indigo-600"
              : "text-gray-400 hover:text-gray-600 hover:bg-white"
          }`}
        >
          {tool.icon}
        </button>
      ))}
    </div>
  );
}

export default SignatureToolbar;