import { useEffect, useState } from "react";
import { checkAdmin } from "@/lib/supabase";

export function useAdminGate() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAdmin()
      .then((admin) => {
        setIsAdmin(admin);
        setLoading(false);
      })
      .catch(() => {
        setIsAdmin(false);
        setLoading(false);
      });
  }, []);

  return { isAdmin, loading };
}
