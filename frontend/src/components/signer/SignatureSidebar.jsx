export default function SignatureSidebar({ signatures }) {

  return (
    <div className="w-48 border-r p-3">

      <h3 className="font-semibold mb-3">
        Signatures
      </h3>

      {signatures.map((s, i) => (
        <img
          key={i}
          src={s}
          className="mb-3"
        />
      ))}

    </div>
  );
}