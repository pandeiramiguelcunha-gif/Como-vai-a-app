import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "@/App";
import axios from "axios";

const AuthCallback = () => {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const hasProcessed = useRef(false);

  useEffect(() => {
    // Prevent double processing in StrictMode
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const processAuth = async () => {
      // Extract session_id from URL fragment
      const hash = window.location.hash;
      const sessionIdMatch = hash.match(/session_id=([^&]+)/);
      
      if (!sessionIdMatch) {
        console.error("No session_id found in URL");
        navigate("/login", { replace: true });
        return;
      }

      const sessionId = sessionIdMatch[1];

      try {
        // Exchange session_id for user data via backend
        const response = await axios.post(
          `${API}/auth/session`,
          { session_id: sessionId },
          { withCredentials: true }
        );

        setUser(response.data.user);
        
        // Navigate based on role
        const user = response.data.user;
        if (user.role === "admin") {
          navigate("/admin", { replace: true, state: { user } });
        } else if (user.role === "driver") {
          navigate("/driver", { replace: true, state: { user } });
        } else {
          navigate("/dashboard", { replace: true, state: { user } });
        }
      } catch (error) {
        console.error("Auth callback error:", error);
        navigate("/login", { replace: true });
      }
    };

    processAuth();
  }, [navigate, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
      <div className="text-center">
        <img 
          src="https://customer-assets.emergentagent.com/job_mobility-hub-ao/artifacts/x84nkfdk_image_2dd54583-bc62-4a77-a5d8-051a845fd64e.png" 
          alt="PMC Logo" 
          className="h-20 w-auto mx-auto mb-6 animate-pulse"
        />
        <p className="text-[#475569]">A processar autenticação...</p>
      </div>
    </div>
  );
};

export default AuthCallback;
