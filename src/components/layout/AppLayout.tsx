import { ReactNode } from "react";
import { BottomNavigation } from "./BottomNavigation";

export interface AppLayoutProps {
  children: ReactNode;
  hideBottomNav?: boolean;
}

export function AppLayout({ children, hideBottomNav = false }: AppLayoutProps) {
  return (
    <div className="app-container">
      <main className="min-h-screen">{children}</main>
      {!hideBottomNav && <BottomNavigation />}
    </div>
  );
}
