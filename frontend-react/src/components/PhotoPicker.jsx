import { useEffect, useMemo, useRef, useState } from "react";

export const MAX_PHOTO_MB = 5;
export const MAX_PHOTOS = 8;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

// Choose photos (click or drag & drop), see previews, remove before sending.
// The parent owns the list of File objects. The server checks everything again.
export default function PhotoPicker({ files, onChange, max = MAX_PHOTOS, disabled }) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  const previews = useMemo(
    () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [files]
  );

  // Free the temporary preview URLs when the list changes or the form closes.
  useEffect(
    () => () => previews.forEach((p) => URL.revokeObjectURL(p.url)),
    [previews]
  );

  const addFiles = (list) => {
    const incoming = Array.from(list || []);
    if (!incoming.length) return;

    const accepted = [];
    let problem = "";

    for (const file of incoming) {
      if (!ALLOWED.includes(file.type)) {
        problem = `"${file.name}" is not a JPG, PNG or WEBP photo.`;
      } else if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
        problem = `"${file.name}" is bigger than ${MAX_PHOTO_MB} MB.`;
      } else if (files.length + accepted.length >= max) {
        problem = `You can add up to ${max} photos.`;
      } else {
        accepted.push(file);
      }
    }

    setError(problem);
    if (accepted.length) onChange([...files, ...accepted]);
    if (inputRef.current) inputRef.current.value = "";
  };

  const remove = (index) => {
    setError("");
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="pp">
      <div
        className={`pp-drop ${dragging ? "is-drag" : ""} ${disabled ? "is-off" : ""}`}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !disabled) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) addFiles(e.dataTransfer.files);
        }}
        role="button"
        tabIndex={0}
        aria-label="Add photos"
      >
        <span className="pp-icon">⇪</span>
        <strong>Drop photos here or click to choose</strong>
        <small>
          JPG, PNG or WEBP · up to {MAX_PHOTO_MB} MB each · {files.length}/{max} selected
        </small>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          onChange={(e) => addFiles(e.target.files)}
        />
      </div>

      {error && <p className="role-err pp-error">{error}</p>}

      {previews.length > 0 && (
        <ul className="pp-grid">
          {previews.map(({ file, url }, index) => (
            <li key={`${file.name}-${file.size}-${index}`} className="pp-item">
              <img src={url} alt={file.name} />
              {index === 0 && <span className="pp-cover">Cover</span>}
              <button
                type="button"
                className="pp-remove"
                onClick={() => remove(index)}
                disabled={disabled}
                aria-label={`Remove ${file.name}`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
