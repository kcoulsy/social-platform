import { api } from "./api";

export async function uploadFile(kind: string, file: File): Promise<unknown> {
  const fd = new FormData();
  fd.set("kind", kind);
  fd.set("file", file);
  return api("/api/upload", { method: "POST", body: fd });
}
