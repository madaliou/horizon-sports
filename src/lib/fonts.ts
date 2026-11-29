import { Fraunces, Manrope } from "next/font/google"

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
})

const sans = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
})

export const fontClasses = `${display.variable} ${sans.variable}`
