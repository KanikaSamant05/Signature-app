export default function SignaturePreview({ src }) {

  if (!src) return null;

  return (
    <img
      src={src}
      className="h-16"
    />
  );
}