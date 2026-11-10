import { useState } from "react";
import { apiFetch, imageUrl } from "../api";
import { uploadPhotos } from "../photoUpload";
import PhotoPicker, { MAX_PHOTOS } from "./PhotoPicker";

// Owner tool for one existing property: see, delete and add photos.
export default function PropertyPhotos({ property, onChanged }) {
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });

  const photos = property.images || [];
  const room = MAX_PHOTOS - photos.length;

  const remove = async (url) => {
    setBusy(true);
    setMsg({ type: "", text: "" });
    try {
      await apiFetch(`/api/owner/properties/${property.property_id}/images`, {
        method: "DELETE",
        auth: true,
        body: { image_url: url },
      });
      await onChanged();
    } catch (err) {
      setMsg({ type: "err", text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const upload = async () => {
    setBusy(true);
    setMsg({ type: "", text: "" });

    const { failed, lastError } = await uploadPhotos(
      property.property_id,
      files,
      (n, total) => setProgress(`Uploading ${n} of ${total}...`)
    );

    setProgress("");
    setBusy(false);
    setFiles([]);

    if (failed) {
      setMsg({
        type: "err",
        text: `${failed} photo${failed > 1 ? "s" : ""} could not be uploaded: ${lastError}`,
      });
    } else {
      setMsg({ type: "ok", text: "Photos uploaded." });
    }

    await onChanged();
  };

  return (
    <div className="ph-panel">
      {photos.length > 0 && (
        <ul className="pp-grid">
          {photos.map((url, index) => (
            <li key={url} className="pp-item">
              <img src={imageUrl(url)} alt={`${property.title} ${index + 1}`} />
              {index === 0 && <span className="pp-cover">Cover</span>}
              <button
                type="button"
                className="pp-remove"
                onClick={() => remove(url)}
                disabled={busy}
                aria-label="Delete photo"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      {room > 0 ? (
        <>
          <PhotoPicker files={files} onChange={setFiles} max={room} disabled={busy} />
          {files.length > 0 && (
            <button type="button" className="b mt" onClick={upload} disabled={busy}>
              {busy ? progress || "Working..." : `Upload ${files.length} photo${files.length > 1 ? "s" : ""}`}
            </button>
          )}
        </>
      ) : (
        <p className="mu">This property has the maximum of {MAX_PHOTOS} photos.</p>
      )}

      {msg.text && (
        <p className={msg.type === "err" ? "role-err" : "msg"}>{msg.text}</p>
      )}
    </div>
  );
}
