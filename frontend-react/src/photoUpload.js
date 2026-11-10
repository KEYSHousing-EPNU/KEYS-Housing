import { apiFetch } from "./api";

// Send photos one by one so one bad file never blocks the others.
export async function uploadPhotos(propertyId, files, onProgress) {
  let failed = 0;
  let lastError = "";

  for (let i = 0; i < files.length; i += 1) {
    onProgress?.(i + 1, files.length);
    const body = new FormData();
    body.append("file", files[i]);

    try {
      await apiFetch(`/api/owner/properties/${propertyId}/images`, {
        method: "POST",
        auth: true,
        body,
      });
    } catch (err) {
      failed += 1;
      lastError = err.message;
    }
  }

  return { failed, lastError };
}
