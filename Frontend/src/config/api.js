export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Uploaded files may be a Cloudinary URL (absolute) or a legacy local path (relative).
export function resolveFileUrl(pathOrUrl) {
  if (!pathOrUrl) return pathOrUrl;
  return pathOrUrl.startsWith("http") ? pathOrUrl : `${API_BASE_URL}${pathOrUrl}`;
}
