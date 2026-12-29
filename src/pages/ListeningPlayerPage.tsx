import { Navigate } from "react-router-dom";

/**
 * Legacy 5-minute and short-second listening clips were removed;
 * redirect any old bookmark cleanly to the Story Listening hub.
 */
export function ListeningPlayerPage() {
  return <Navigate to="/listening" replace />;
}
