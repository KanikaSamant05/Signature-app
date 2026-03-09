// src/components/several/SignatureRequestModal.jsx
import ReceiverRow from "./ReceiverRow";
import SettingsSection from "./SettingsSection";

const AddReceiverIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
    <circle cx="9" cy="7" r="4" />
    <path d="M3 20c0-3.3 2.7-6 6-6h4" />
    <path d="M19 13v6m-3-3h6" />
  </svg>
);

function SignatureRequestModal({
  receivers,
  settings,
  isSubmitting,
  submitError,
  onReceiverChange,
  onReceiverRemove,
  onReceiverAdd,
  onSettingChange,
  onApply,
  onCancel,
}) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* HEADER */}
        <div className="px-8 pt-7 pb-4 border-b border-gray-100">
          <h2 className="text-2xl font-bold text-gray-900">Create your signature request</h2>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto px-8 py-5">

          {/* RECEIVERS */}
          <div>
            <p className="text-sm font-medium text-gray-600 mb-3">Who will receive your document?</p>

            <div className="border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100">
              {receivers.map((receiver, index) => (
                <div key={receiver.id} className="px-4 bg-white hover:bg-gray-50 transition-colors">
                  <ReceiverRow
                    receiver={receiver}
                    index={index}
                    onChange={onReceiverChange}
                    onRemove={onReceiverRemove}
                  />
                </div>
              ))}

              {/* ADD RECEIVER */}
              <button
                onClick={onReceiverAdd}
                className="w-full flex items-center justify-center gap-2 py-3 bg-blue-50 hover:bg-blue-100 text-blue-600 text-sm font-semibold transition-colors"
              >
                <AddReceiverIcon />
                ADD RECEIVER
              </button>
            </div>
          </div>

          {/* SETTINGS */}
          <SettingsSection settings={settings} onChange={onSettingChange} />

          {/* ERROR */}
          {submitError && (
            <div className="mt-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
              {submitError}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="px-8 py-4 border-t border-gray-100 flex justify-end items-center gap-4">
          <button
            onClick={onCancel}
            className="text-red-500 hover:text-red-700 text-sm font-semibold underline transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onApply}
            disabled={isSubmitting}
            className={`px-8 py-2.5 rounded-xl text-white font-semibold text-sm transition-all ${
              isSubmitting
                ? "bg-red-300 cursor-not-allowed"
                : "bg-red-500 hover:bg-red-600 shadow-sm hover:shadow-md"
            }`}
          >
            {isSubmitting ? "Sending..." : "Apply"}
          </button>
        </div>

      </div>
    </div>
  );
}

export default SignatureRequestModal;