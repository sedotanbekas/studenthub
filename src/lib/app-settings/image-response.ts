/** Cache-Control bawaan gambar publik: 1 hari (URL berversi ?v= berganti saat gambar diganti). */
const DEFAULT_IMAGE_CACHE_CONTROL = "public, max-age=86400";

/** Respons gambar publik (logo & ikon aplikasi, logo sekolah): tanpa eksekusi konten; `cacheControl` opsional. */
export function publicImageResponse(
  file: { readonly data: Uint8Array; readonly mimeType: string },
  cacheControl: string = DEFAULT_IMAGE_CACHE_CONTROL,
): Response {
  return new Response(new Uint8Array(file.data), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Content-Length": String(file.data.byteLength),
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
