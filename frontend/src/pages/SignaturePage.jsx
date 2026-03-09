import { useState } from "react";
import SignatureModal from "../components/signer/SignatureModal";

export default function SignaturePage() {

  const [modalOpen,setModalOpen] = useState(false);
  const [signatures,setSignatures] = useState([]);

  const addSignature = (sig)=>{
    setSignatures([...signatures,sig]);
  }

  return (
    <div className="p-10">

      <h1 className="text-2xl font-bold mb-6">
        My Signatures
      </h1>

      <button
        onClick={()=>setModalOpen(true)}
        className="bg-red-500 text-white px-4 py-2 rounded"
      >
        Create Signature
      </button>

      {/* saved signatures */}

      <div className="grid grid-cols-3 gap-6 mt-8">

        {signatures.map((sig,i)=>(
          <div
            key={i}
            className="border rounded p-4 flex items-center justify-center"
          >
            <img src={sig} className="h-16"/>
          </div>
        ))}

      </div>

      <SignatureModal
        open={modalOpen}
        onClose={()=>setModalOpen(false)}
        onSave={addSignature}
      />

    </div>
  );
}