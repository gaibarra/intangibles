"use client";

import { useState, useEffect } from "react";
import { fetchEvidence, uploadEvidence, Evidence } from "@/lib/api";
import { DocumentArrowUpIcon, DocumentIcon } from "@heroicons/react/24/outline";

export default function DataRoomPanel({ companyId, companyName }: { companyId: number; companyName: string }) {
    const [evidences, setEvidences] = useState<Evidence[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [description, setDescription] = useState("");
    const [file, setFile] = useState<File | null>(null);

    useEffect(() => {
        async function loadData() {
            setLoading(true);
            setError(null);
            try {
                const data = await fetchEvidence(companyId);
                setEvidences(data);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Error al cargar la evidencia");
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [companyId]);

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) return;

        setUploading(true);
        setError(null);
        try {
            const newEv = await uploadEvidence(companyId, file, description);
            setEvidences([newEv, ...evidences]);
            setFile(null);
            setDescription("");
            if (document.getElementById("file_input")) {
                (document.getElementById("file_input") as HTMLInputElement).value = "";
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Error al subir archivo");
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="bg-white rounded-lg border shadow-sm p-6 mt-4">
            <div className="border-b pb-4 mb-4">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <DocumentIcon className="w-6 h-6" /> Data Room ({companyName})
                </h2>
                <p className="text-sm text-gray-500 mt-1">Sube la documentación soporte (Patentes, contratos, etc.) asociada con la evaluación.</p>
            </div>

            <div className="flex flex-col md:flex-row gap-6">
                {/* Upload Form */}
                <div className="w-full md:w-1/3">
                    <form onSubmit={handleUpload} className="bg-slate-50 p-4 rounded-lg border">
                        <h3 className="font-semibold text-sm mb-3">Subir nueva evidencia</h3>

                        {error && <p className="rounded bg-red-50 text-red-700 text-xs p-2 mb-3 border border-red-200">{error}</p>}

                        <div className="space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Descripción</label>
                                <input
                                    type="text"
                                    required
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Ej. Registro de marca"
                                    className="w-full rounded border px-3 py-2 text-sm bg-white"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Archivo PDF o Imagen</label>
                                <input
                                    id="file_input"
                                    type="file"
                                    required
                                    accept=".pdf,image/*"
                                    onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                                    className="w-full text-sm text-gray-500 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-slate-900 file:text-white hover:file:bg-slate-800"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={uploading || !file}
                                className="w-full mt-2 flex justify-center items-center gap-2 rounded bg-slate-900 py-2 text-sm text-white disabled:opacity-50"
                            >
                                <DocumentArrowUpIcon className="w-4 h-4" />
                                {uploading ? "Subiendo..." : "Subir Archivo"}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Evidence List */}
                <div className="w-full md:w-2/3">
                    {loading ? (
                        <div className="p-12 flex justify-center">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-slate-900"></div>
                        </div>
                    ) : evidences.length === 0 ? (
                        <div className="p-8 text-center border-2 border-dashed rounded-lg bg-gray-50 flex flex-col items-center justify-center">
                            <DocumentIcon className="w-8 h-8 text-gray-300 mb-2" />
                            <p className="text-sm text-gray-500">No hay documentos cargados en el Data Room.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {evidences.map((ev) => (
                                <div key={ev.id} className="flex items-center justify-between p-3 border rounded shadow-sm hover:shadow-md transition-shadow">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-blue-50 text-blue-600 rounded">
                                            <DocumentIcon className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium">{ev.description || "Doc " + ev.id}</p>
                                            <p className="text-xs text-gray-500">{new Date(ev.uploaded_at).toLocaleString()}</p>
                                        </div>
                                    </div>
                                    <a
                                        href={`${process.env.NEXT_PUBLIC_API_BASE_URL?.replace("/api", "") || "http://localhost:8000"}${ev.file}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs border px-3 py-1.5 rounded hover:bg-slate-50 font-medium"
                                    >
                                        Ver
                                    </a>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
