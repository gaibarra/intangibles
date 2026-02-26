"use client";

import { useEffect, useState } from "react";
import { fetchInvitations, createInvitation, OrganizationInvitation } from "@/lib/api";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function TeamPage() {
    const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [emailToInvite, setEmailToInvite] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        loadInvitations();
    }, []);

    async function loadInvitations() {
        try {
            setIsLoading(true);
            const data = await fetchInvitations();
            setInvitations(data);
        } catch (err: any) {
            setError(err.message || "Error al cargar las invitaciones");
        } finally {
            setIsLoading(false);
        }
    }

    async function handleInvite(e: React.FormEvent) {
        e.preventDefault();
        if (!emailToInvite) return;

        setIsSubmitting(true);
        setError(null);
        try {
            const newInvite = await createInvitation(emailToInvite);
            setInvitations([newInvite, ...invitations]);
            setEmailToInvite("");
        } catch (err: any) {
            setError(err.message || "Error al invitar colega");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <ProtectedRoute>
            <div className="mx-auto max-w-4xl py-8">
                <h1 className="mb-2 text-2xl font-bold text-slate-900">Mi Equipo / Organización</h1>
                <p className="mb-8 text-slate-600">
                    Administra los colegas y consultores vinculados a tu cuenta y datos.
                </p>

                {error && (
                    <div className="mb-6 rounded border-l-4 border-red-500 bg-red-50 p-4 font-medium text-red-800 shadow-sm">
                        {error}
                    </div>
                )}

                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm mb-10">
                    <h2 className="mb-4 text-xl font-bold text-slate-800 border-b pb-2">Invitar nuevo miembro</h2>
                    <form onSubmit={handleInvite} className="flex gap-4 items-center">
                        <div className="flex-1">
                            <input
                                type="email"
                                placeholder="correo@empresa.com"
                                value={emailToInvite}
                                onChange={(e) => setEmailToInvite(e.target.value)}
                                required
                                className="w-full rounded-md border border-slate-300 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded-md bg-blue-600 px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 transition-colors"
                        >
                            {isSubmitting ? "Enviando..." : "Enviar Invitación"}
                        </button>
                    </form>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                    <div className="border-b bg-slate-50 p-6 pb-4">
                        <h2 className="text-xl font-bold text-slate-800">Invitaciones Enviadas</h2>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Correo
                                    </th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Fecha de Envío
                                    </th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Estado
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={3} className="px-6 py-8 text-center text-sm text-gray-500">
                                            Cargando invitaciones...
                                        </td>
                                    </tr>
                                ) : invitations.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="px-6 py-8 text-center text-sm text-gray-500">
                                            No has enviado invitaciones todavía.
                                        </td>
                                    </tr>
                                ) : (
                                    invitations.map((inv) => (
                                        <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                                                {inv.email}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                                                {new Date(inv.created_at).toLocaleDateString()} {new Date(inv.created_at).toLocaleTimeString()}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {inv.is_accepted ? (
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                        Aceptada
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                                        Pendiente
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}
