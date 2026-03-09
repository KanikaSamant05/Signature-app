export default function UploadSignature({ onChange }) {

  const handleFile = (e) => {

    const file = e.target.files[0];

    if (!file) return;

    const url = URL.createObjectURL(file);

    onChange(url);
  };

  return (
    <div className="border-2 border-dashed p-10 text-center">

      <input
        type="file"
        onChange={handleFile}
        className="cursor-pointer"
      />

    </div>
  );
}