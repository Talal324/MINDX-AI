import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title:'MINDX — Think. Investigate. Outsmart.', description:'AI-powered interactive mystery, puzzle, quiz and adventure games.' };
export default function RootLayout({ children }: Readonly<{children:React.ReactNode}>) { return <html lang="en"><body>{children}</body></html>; }
