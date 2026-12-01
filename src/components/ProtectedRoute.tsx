import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/useAuth";

export default function ProtectedRoute({ children, permission }: { children: React.ReactNode; permission?: string }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <main className="container mx-auto min-h-screen px-4 pt-32"><div className="h-48 animate-pulse rounded-2xl bg-muted" /></main>;
  }
  if (!user) {
    const returnTo = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?returnTo=${returnTo}`} replace />;
  }
  if (permission && !user.permissions.includes(permission)) {
    return (
      <main className="container mx-auto min-h-screen px-4 pt-32">
        <h1 className="text-3xl font-bold">Access denied</h1>
        <p className="mt-2 text-muted-foreground">Your account is not permitted to view this section.</p>
      </main>
    );
  }
  return children;
}
