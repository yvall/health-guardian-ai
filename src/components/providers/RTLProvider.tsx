import { useRTL } from "@/hooks/useRTL";

interface RTLProviderProps {
  children: React.ReactNode;
}

export function RTLProvider({ children }: RTLProviderProps) {
  useRTL();
  return <>{children}</>;
}
