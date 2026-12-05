import { ADMINS, MONITORS, type PolicyRule } from "./types";

/**
 * Aksi POLICY domain sekolah. Lokasi/geofence/zona waktu/rekening hanya lewat schools.manage
 * (SUPER_ADMIN); admin sekolah hanya jadwal & hari sekolah lewat schools.settings.update, serta
 * tema warna sekolah lewat schools.theme.* (siswa menerima tema lewat /auth/me, bukan aksi ini). Identitas tampilan
 * (nama, logo, bentuk, huruf) lewat schools.identity.*: baca ADMINS, ubah khusus admin utama.
 */
export const schoolsPolicy = {
  "schools.manage": { roles: ["SUPER_ADMIN"] },
  "schools.profile.read": { roles: MONITORS },
  "schools.settings.update": { roles: ADMINS },
  "schools.theme.read": { roles: ADMINS },
  "schools.theme.update": { roles: ADMINS },
  "schools.identity.read": { roles: ADMINS },
  "schools.identity.update": { roles: ADMINS, primarySchoolAdminOnly: true },
} as const satisfies Record<string, PolicyRule>;
