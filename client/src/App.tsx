import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import GenerateCV from "./pages/GenerateCV";
import SignIn from "./pages/SignIn";

function App() {
	return (
		<Routes>
			<Route path="/signin" element={<SignIn />} />
			<Route
				path="/"
				element={
					<ProtectedRoute>
						<GenerateCV />
					</ProtectedRoute>
				}
			/>
			<Route path="*" element={<Navigate to="/" replace />} />
		</Routes>
	);
}

export default App;
