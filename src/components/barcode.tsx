const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

// Scannable Code 128 image of an item's inventory ID, drawn by the API.
export function Barcode({ value }: { value?: string }) {
  if (!value) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${API_URL}/barcodes?text=${encodeURIComponent(value)}`}
      alt={`Barcode ${value}`}
      loading="lazy"
      className="h-16 w-auto max-w-full rounded bg-white"
    />
  );
}
