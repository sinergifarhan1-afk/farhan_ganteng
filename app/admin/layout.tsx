import "./admin.css";

export const metadata = { title: "Reglow Admin", robots: { index: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen">{children}</div>;
}
