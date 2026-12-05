import { Fredoka, Lexend, Lora, Nunito, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";

/** Huruf bawaan aplikasi (satu-satunya yang di-preload); pasangan huruf lain diunduh browser saat dipakai. */
export const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap", preload: true });
export const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap", preload: false });
export const lexend = Lexend({ subsets: ["latin"], variable: "--font-lexend", display: "swap", preload: false });
export const lora = Lora({ subsets: ["latin"], variable: "--font-lora", display: "swap", preload: false });
export const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap", preload: false });
/** Hanya logo kata platform ("studenthub.id", splash, ProviderCredit). */
export const fredoka = Fredoka({ subsets: ["latin"], weight: "700", variable: "--font-fredoka", display: "swap", preload: false });

export const FONT_CLASSNAMES: string = [jakarta, nunito, lexend, lora, spaceGrotesk, fredoka].map(f => f.variable).join(" ");
