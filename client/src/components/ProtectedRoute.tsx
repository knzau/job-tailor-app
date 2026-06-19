import { Navigate } from "react-router-dom";
import { authClient } from "../lib/auth";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
	const { data: session } = authClient.useSession();
	const token = localStorage.getItem("auth_token");

	if (!session && !token) {
		return <Navigate to="/signin" replace />;
	}

	return <>{children}</>;
}
