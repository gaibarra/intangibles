import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";

export function useAuth() {
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        // Check local storage on mount
        const savedToken = localStorage.getItem("accessToken");
        if (savedToken) {
            setToken(savedToken);
        }
        setIsLoading(false);
    }, []);

    const login = useCallback(
        (accessToken: string, refreshToken: string) => {
            localStorage.setItem("accessToken", accessToken);
            localStorage.setItem("refreshToken", refreshToken);
            setToken(accessToken);
            router.push("/intangibles"); // Redirect to dashboard after login
        },
        [router]
    );

    const logout = useCallback(() => {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        setToken(null);
        router.push("/login");
    }, [router]);

    return {
        token,
        login,
        logout,
        isAuthenticated: !!token,
        isLoading,
    };
}
