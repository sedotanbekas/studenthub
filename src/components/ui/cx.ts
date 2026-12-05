/** Gabung bagian class yang truthy dengan spasi; false/null/undefined/"" dibuang. */
export function cx(...parts: ReadonlyArray<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
