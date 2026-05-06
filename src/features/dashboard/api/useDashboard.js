import { useState, useCallback } from "react";
import { DashboardRepository } from "../api/dashboard.repository";
import { toast } from "sonner";
import { startOfMonth, format, endOfMonth } from "date-fns";



export function useDashboard() {
    const [kpis, setKpis] = useState(null);
    const [byDependency, setByDependency] = useState([]);
    const [monthlyTrend, setMonthlyTrend] = useState([]);
    const [professionals, setProfessionals] = useState([]);
    const [loading, setLoading] = useState(false);

    const dateRange = {
        from: format(startOfMonth(new Date()), "yyyy-MM-dd"),
        to: format(endOfMonth(new Date()), "yyyy-MM-dd"),
    };
    const fetchAllMetrics = useCallback(async (customRange = null) => {
        setLoading(true);
        const range = customRange || dateRange;
        
        try {
            const [kpiData, depData, trendData, profData] = await Promise.all([
                DashboardRepository.getKPIs(range),
                DashboardRepository.getAppointmentsByDependency(range),
                DashboardRepository.getMonthlyTrend(new Date().getFullYear()),
                DashboardRepository.getProfessionalPerformance(range),

            ]);

            setKpis(kpiData[0]); // la función retornada array con un objeto
            setByDependency(depData);
            setMonthlyTrend(trendData);
            setProfessionals(profData);
        } catch (error) {
            toast.error("error cargando métricas");
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, []);

    const exportToCSV = async (range = null) => {
        try {
            const data = await DashboardRepository.getRawDataForExport(
                range || dateRange,
            );

            const flatData = data.map((row) => ({
                ID: row.id,
                fecha_cita: row.scheduled_date,
                hora: row.scheduled_time,
                dependencia: row.dependencies?.fullname,
                Aprendiz: row.aprendiz?.full_name,
                Documento: row.aprendiz?.document_number,
                profesional: row.professional?.full_name || "sin asignar",
                estado: row.status,
                motivo: row.reason,
                notas: row.notes,
                fecha_creacion: row.created_at,
            }));

            const headers = Object.keys(flatData[0]);
            const csv = [
                headers.join(","),
                ...flatData.map((row) =>
                    headers.map((h) => `${row[h] || ""}`).join(","),
                ),
            ].join("\n");

            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = `reporte_bienestar_${format(new Date(), "yyyy-MM-dd")}.csv`;
            link.click();
            toast.success("reporte descargado");
        } catch (err) {
            toast.error("error exportando datos");
        }
    };

    return {
        kpis,
        byDependency,
        monthlyTrend,
        professionals,
        loading,
        fetchAllMetrics,
        exportToCSV,
    };


}