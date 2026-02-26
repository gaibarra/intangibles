"use client";

import { useAuth } from "@/lib/auth";
import Link from "next/link";

export default function NavHeader() {
    const { isAuthenticated, logout } = useAuth();

    return (
        <header className="border-b bg-white">
            <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
                <div className="flex gap-6 items-center">
                    <Link href="/intangibles" className="font-semibold text-slate-900">
                        Intangibles SaaS
                    </Link>
                    {isAuthenticated && (
                        <>
                            <Link href="/intangibles-questionnaire" className="text-slate-600 hover:text-slate-900">
                                Cuestionario
                            </Link>
                            <Link href="/team" className="text-slate-600 hover:text-slate-900">
                                Mi Equipo
                            </Link>
                        </>
                    )}
                </div>
                <div>
                    {isAuthenticated ? (
                        <button
                            onClick={logout}
                            className="rounded bg-red-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-600 transition-colors"
                        >
                            Cerrar Sesión
                        </button>
                    ) : (
                        <Link
                            href="/login"
                            className="rounded bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-200 transition-colors"
                        >
                            Iniciar Sesión
                        </Link>
                    )}
                </div>
            </nav>
        </header>
    );
}
