import { useRef, useState } from 'react';
import { resizeImage } from '../../utils/resizeImage';

const MAX_FILE_MB = 10;

export default function ImageUpload({ value, onChange, error, onError }) {
  const inputRef = useRef(null);
  const [processing, setProcessing] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onError('Please choose an image file (JPG, PNG or WebP).');
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      onError(`Image must be smaller than ${MAX_FILE_MB} MB.`);
      return;
    }
    setProcessing(true);
    try {
      const dataUrl = await resizeImage(file, 600, 0.75);
      onChange(dataUrl);
    } catch (err) {
      onError(err.message);
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div>
      <p className="mb-1.5 block text-sm font-medium">
        Product image <span className="text-primary">*</span>
      </p>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`flex flex-col items-center gap-4 rounded-xl border-2 border-dashed p-5 sm:flex-row ${
          error ? 'border-primary' : 'border-line'
        }`}
      >
        <div className="flex h-36 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-soft">
          {value ? (
            <img src={value} alt="Preview" data-testid="image-preview" className="h-full w-full object-cover" />
          ) : (
            <span className="px-2 text-center text-xs text-muted">{processing ? 'Processing…' : 'No image'}</span>
          )}
        </div>
        <div className="text-center sm:text-left">
          <p className="text-sm text-muted">Drag & drop an image here, or</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
            <button type="button" onClick={() => inputRef.current?.click()} className="btn-outline px-4 py-2" disabled={processing}>
              {value ? 'Change image' : 'Choose image'}
            </button>
            {value && (
              <button type="button" onClick={() => onChange('')} className="btn px-4 py-2 text-muted hover:text-primary">
                Remove
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-muted">JPG, PNG or WebP, up to {MAX_FILE_MB} MB. Resized automatically.</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Upload product image"
          data-testid="image-input"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
      {error && <p className="mt-1.5 text-sm text-primary" role="alert">{error}</p>}
    </div>
  );
}
