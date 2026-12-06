/**
 * Pemetaan host `panduan.studenthub.id` ke berkas statis di `public/panduan/` (murni, tanpa Next).
 * Dipakai `rewrites().beforeFiles` di next.config.ts. Semua rule hanya berlaku untuk host ini, sehingga
 * `/api`, `/_next`, dan path lain yang tidak ada di folder panduan menjadi 404 di host tersebut (disengaja).
 */
export const PANDUAN_HOST = "panduan.studenthub.id";

export interface PanduanRewrite {
  readonly source: string;
  readonly destination: string;
  has: { type: "host"; value: string }[];
}

/**
 * Catch-all: Next menerapkan rule beforeFiles berurutan pada path yang SUDAH ditulis ulang oleh rule sebelumnya,
 * sehingga `/` -> `/panduan/index.html` akan terkena lagi dan menjadi `/panduan/panduan/...` (404). Maka path yang
 * sudah berawalan `/panduan` dikecualikan.
 */
const CATCH_ALL_SOURCE = "/:path((?!panduan(?:/|$)).*)";

export function panduanRewrites(): PanduanRewrite[] {
  const has = [{ type: "host" as const, value: PANDUAN_HOST }];
  return [
    { source: "/", destination: "/panduan/index.html", has },
    { source: "/:slug([a-z0-9-]+)", destination: "/panduan/:slug.html", has },
    { source: CATCH_ALL_SOURCE, destination: "/panduan/:path", has },
  ];
}
