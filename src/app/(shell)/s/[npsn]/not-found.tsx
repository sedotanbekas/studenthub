import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/state";

/** Halaman masuk sekolah yang tidak ada (NPSN salah, nonaktif, atau demo di produksi): jalan keluar ke halaman masuk umum. */
export default function SchoolNotFound() {
  return <main className="standalone school-missing">
    <h1 className="sr-only">Sekolah tidak ditemukan</h1>
    <EmptyState icon="school" title="Halaman sekolah tidak ditemukan" text="Periksa NPSN di alamat, atau masuk lewat halaman utama." action={<LinkButton variant="primary" href="/hub">Ke halaman masuk</LinkButton>} />
  </main>;
}
