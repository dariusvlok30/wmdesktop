import { AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, ReferenceLine } from "recharts";

interface Props { data: Record<string, string>; }

// Generate a plausible flow-volume curve from FVC and FEV1 values
function generateFlowVolume(fvc: number, fev1: number, pef: number) {
  if (!fvc || !fev1) return [];
  const points = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const vol = (i / steps) * fvc;
    const t = i / steps;
    // Approximate flow: rises quickly to PEF, then declines linearly
    let flow = 0;
    if (t < 0.15) {
      flow = (t / 0.15) * pef;
    } else {
      // Decline from PEF to 0 at FVC
      flow = pef * (1 - ((t - 0.15) / 0.85));
    }
    points.push({ vol: parseFloat(vol.toFixed(2)), flow: parseFloat(Math.max(0, flow).toFixed(2)) });
  }
  return points;
}

export default function SpirometryChart({ data }: Props) {
  const fvc  = parseFloat(data.fvc  ?? "0");
  const fev1 = parseFloat(data.fev1 ?? "0");
  const pef  = parseFloat(data.pef  ?? "0") || (fev1 * 1.5);

  if (!fvc || !fev1) {
    return (
      <div className="h-40 bg-[#0a0a0a] border border-[#1f1f1f] rounded-lg flex items-center justify-center text-[12px] text-[#444]">
        Enter FVC and FEV1 to see flow-volume curve
      </div>
    );
  }

  const chartData = generateFlowVolume(fvc, fev1, pef);
  const ratio = fev1 / fvc;

  return (
    <div className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-lg p-4">
      <p className="text-[11px] text-[#555] mb-1 uppercase tracking-wide">Flow-Volume Curve</p>
      <div className="flex gap-4 text-[11px] text-[#555] mb-3 flex-wrap">
        <span>FVC <span className="text-white font-medium">{fvc}L</span></span>
        <span>FEV1 <span className="text-white font-medium">{fev1}L</span></span>
        <span>Ratio <span className={`font-medium ${ratio < 0.7 ? "text-red-400" : "text-green-400"}`}>{(ratio * 100).toFixed(0)}%</span></span>
        {pef > 0 && <span>PEF <span className="text-white font-medium">{pef.toFixed(1)} L/s</span></span>}
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={chartData} margin={{ top: 5, right: 10, bottom: 20, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" />
          <XAxis dataKey="vol" type="number" domain={[0, fvc]} tick={{ fill: "#555", fontSize: 11 }} label={{ value: "Volume (L)", position: "insideBottom", fill: "#444", fontSize: 11, dy: 15 }} />
          <YAxis tick={{ fill: "#555", fontSize: 11 }} label={{ value: "Flow (L/s)", angle: -90, position: "insideLeft", fill: "#444", fontSize: 11 }} />
          <ReferenceLine x={fev1} stroke="#60a5fa" strokeDasharray="3 3" label={{ value: "FEV1", fill: "#60a5fa", fontSize: 10 }} />
          <Tooltip contentStyle={{ background: "#111", border: "1px solid #2a2a2a", borderRadius: 6, fontSize: 12 }} formatter={(v: number) => [`${v} L/s`, "Flow"]} labelFormatter={(l: number) => `Vol: ${l}L`} />
          <Area type="monotone" dataKey="flow" stroke="#a78bfa" fill="#a78bfa" fillOpacity={0.15} strokeWidth={2} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
      {ratio < 0.7 && <p className="text-[11px] text-red-400 mt-1">⚠ FEV1/FVC {"<"} 70% — consistent with airflow obstruction</p>}
    </div>
  );
}
