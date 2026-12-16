import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BDAP Management Portal',
  description: 'Blood Donors Across Pakistan - NGO Operations Portal',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
