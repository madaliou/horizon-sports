import { Manrope } from "next/font/google"

const sans = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
})

export const fontClasses = sans.variable
