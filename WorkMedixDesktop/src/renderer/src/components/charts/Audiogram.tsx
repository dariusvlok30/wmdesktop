import { LineChart, Line, XAxis, YAxis, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip } from "recharts";

const FREQS = [500, 1000, 2000, 3000, 4000, 6000, 8000];

interface Props { data: Record<string, string>; }

export default function Audiogram({ data }: Props) {
  const hasData = FREQS.some(f => data[`right_${f}`] || data[`left_${f}`]);
  if (!hasData) return <div className="h-40 bg-[#0a0a0a] border border-[#1f1f1f] rounded-lg flex items-center justify-center text-[12px] text-[#444]">Enter values above to see audiogram</div>;

  const rightData = FREQS.map(f => ({ freq: f, dB: data[`right_${f}`] ? parseInt(data[`right_${f}`]) : null })).filter(d => d.dB !== null);
  const leftData  = FREQS.map(f => ({ freq: f, dB: data[`left_${f}`]  ? parseInt(data[`left_${f}`])  : null })).filter(d => d.dB !== null);

  const combined = FREQS.map(f => ({
    freq: f >= 1000 ? `${f / 1000}k` : `${f}`,
    right: data[`right_${f}`] ? parseInt(data[`right_${f}`]) : undefined,
    left:  data[`left_${f}`]  ? parseInt(data[`left_${f}`])  : undefined,
  }));

  return (
    <div className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-lg p-4">
      <p className="text-[11px] text-[#555] mb-3 uppercase tracking-wide">Audiogram</p>
      <div className="flex gap-4 text-[11px] text-[#555] mb-2">
        <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-red-400 inline-block" /> Right ear</span>
        <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-blue-400 inline-block" /> Left ear</span>
        <span className="flex items-center gap-1 ml-auto text-amber-400">25dB threshold</span>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={combined} margin={{ top: 5, right: 10, bottom: 5, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" />
          <XAxis dataKey="freq" tick={{ fill: "#555", fontSize: 11 }} label={{ value: "Frequency (Hz)", position: "insideBottom", fill: "#444", fontSize: 11, dy: 10 }} />
          <YAxis reversed domain={[0, 110]} tick={{ fill: "#555", fontSize: 11 }} label={{ value: "dB HL", angle: -90, position: "insideLeft", fill: "#444", fontSize: 11 }} />
          <ReferenceLine y={25} stroke="#f59e0b" strokeDasharray="4 4" strokeOpacity={0.6} />
          <Tooltip contentStyle={{ background: "#111", border: "1px solid #2a2a2a", borderRadius: 6, fontSize: 12 }} labelStyle={{ color: "#aaa" }} itemStyle={{ color: "#fff" }} />
          <Line type="linear" dataKey="right" stroke="#f87171" strokeWidth={2} dot={{ fill: "#f87171", r: 4 }} connectNulls={false} name="Right" />
          <Line type="linear" dataKey="left"  stroke="#60a5fa" strokeWidth={2} dot={{ fill: "#60a5fa", r: 4, shape: "cross" }} connectNulls={false} name="Left" />
        </LineChart>
      </ResponsiveContainer>
      <p className="text-[10px] text-[#444] mt-2">* Results above 25dB indicate hearing loss at that frequency.</p>
      {(rightData.some(d => (d.dB ?? 0) > 25) || leftData.some(d => (d.dB ?? 0) > 25)) && (
        <p className="text-[11px] text-amber-400 mt-1">⚠ Elevated thresholds detected — review audiogram</p>
      )}
    </div>
  );
}
