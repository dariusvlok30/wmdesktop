import { useEffect, useState, useCallback, useRef } from "react";
import {
  ArrowLeft, Check, ChevronRight, Loader2, Save,
  Wind, Ear, Eye, Heart, Scale, FlaskConical, User, Award,
} from "lucide-react";
import type { Page } from "../App";
import SignaturePad from "../components/SignaturePad";
import SpirometryChart from "../components/charts/SpirometryChart";
import Audiogram from "../components/charts/Audiogram";

type TestType = "general" | "height_weight" | "blood_pressure" | "vision" | "urine" | "audiometry" | "spirometry";
type ResultStatus = "normal" | "borderline" | "abnormal" | "refer";
type FitnessStatus = "fit" | "fit_with_condition" | "temporarily_unfit" | "unfit";

const TEST_STEPS: TestType[] = ["general", "height_weight", "blood_pressure", "vision", "urine", "audiometry", "spirometry"];

const TEST_META: Record<TestType, { label: string; icon: React.ElementType }> = {
  general:        { label: "General",        icon: User },
  height_weight:  { label: "Height / Weight",icon: Scale },
  blood_pressure: { label: "Blood Pressure", icon: Heart },
  vision:         { label: "Vision",         icon: Eye },
  urine:          { label: "Urine",          icon: FlaskConical },
  audiometry:     { label: "Audiometry",     icon: Ear },
  spirometry:     { label: "Spirometry",     icon: Wind },
};

const STATUS_OPTS: Array<{ value: ResultStatus; label: string; color: string }> = [
  { value: "normal",     label: "Normal",    color: "text-green-400 border-green-400/30 bg-green-400/10" },
  { value: "borderline", label: "Borderline",color: "text-amber-400 border-amber-400/30 bg-amber-400/10" },
  { value: "abnormal",   label: "Abnormal",  color: "text-orange-400 border-orange-400/30 bg-orange-400/10" },
  { value: "refer",      label: "Refer",     color: "text-red-400 border-red-400/30 bg-red-400/10" },
];

const FITNESS_OPTS: Array<{ value: FitnessStatus; label: string; color: string }> = [
  { value: "fit",                 label: "Fit",                    color: "border-green-400 bg-green-400/10 text-green-400" },
  { value: "fit_with_condition",  label: "Fit with Condition",     color: "border-amber-400 bg-amber-400/10 text-amber-400" },
  { value: "temporarily_unfit",   label: "Temporarily Unfit",      color: "border-orange-400 bg-orange-400/10 text-orange-400" },
  { value: "unfit",               label: "Unfit",                  color: "border-red-400 bg-red-400/10 text-red-400" },
];

interface TestData { status: ResultStatus | null; notes: string; data: Record<string, string> }
type ResultsMap = Partial<Record<TestType, TestData>>;

// ── Field components ──────────────────────────────────────────────────────────
function Field({ label, value, onChange, placeholder, unit }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; unit?: string;
}) {
  return (
    <div>
      <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">{label}</label>
      <div className="flex items-center gap-2">
        <input
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white placeholder:text-[#444] focus:outline-none focus:border-[#333]"
        />
        {unit && <span className="text-[12px] text-[#555] flex-shrink-0">{unit}</span>}
      </div>
    </div>
  );
}

// ── Test form panels ──────────────────────────────────────────────────────────
function GeneralForm({ data, onChange }: { data: TestData; onChange: (d: TestData) => void }) {
  const f = (key: string) => data.data[key] ?? "";
  const set = (key: string, v: string) => onChange({ ...data, data: { ...data.data, [key]: v } });
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-[#555]">General health assessment and medical history review.</p>
      <Field label="Chief Complaint / Reason for Visit" value={f("complaint")} onChange={v => set("complaint", v)} placeholder="Routine annual screening" />
      <Field label="Current Medications" value={f("medications")} onChange={v => set("medications", v)} placeholder="None" />
      <Field label="Allergies" value={f("allergies")} onChange={v => set("allergies", v)} placeholder="NKDA" />
      <div>
        <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">Medical History Notes</label>
        <textarea value={f("history")} onChange={e => set("history", e.target.value)} rows={3} placeholder="Previous conditions, surgeries, family history…" className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white placeholder:text-[#444] focus:outline-none focus:border-[#333] resize-none" />
      </div>
    </div>
  );
}

function HeightWeightForm({ data, onChange }: { data: TestData; onChange: (d: TestData) => void }) {
  const f = (k: string) => data.data[k] ?? "";
  const set = (k: string, v: string) => {
    const updated = { ...data.data, [k]: v };
    const h = parseFloat(updated.height_cm); const w = parseFloat(updated.weight_kg);
    if (h && w) { const bmi = (w / ((h / 100) ** 2)).toFixed(1); updated.bmi = bmi; }
    onChange({ ...data, data: updated });
  };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Height" value={f("height_cm")} onChange={v => set("height_cm", v)} placeholder="170" unit="cm" />
        <Field label="Weight" value={f("weight_kg")} onChange={v => set("weight_kg", v)} placeholder="72" unit="kg" />
      </div>
      <div className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2">
        <span className="text-[11px] text-[#555] uppercase tracking-wide">BMI </span>
        <span className="text-[15px] font-semibold text-white">{f("bmi") || "—"}</span>
        {f("bmi") && (
          <span className="ml-2 text-[12px] text-[#555]">
            {parseFloat(f("bmi")) < 18.5 ? "Underweight" : parseFloat(f("bmi")) < 25 ? "Normal" : parseFloat(f("bmi")) < 30 ? "Overweight" : "Obese"}
          </span>
        )}
      </div>
    </div>
  );
}

function BPForm({ data, onChange }: { data: TestData; onChange: (d: TestData) => void }) {
  const f = (k: string) => data.data[k] ?? "";
  const set = (k: string, v: string) => onChange({ ...data, data: { ...data.data, [k]: v } });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Systolic" value={f("systolic")} onChange={v => set("systolic", v)} placeholder="120" unit="mmHg" />
        <Field label="Diastolic" value={f("diastolic")} onChange={v => set("diastolic", v)} placeholder="80" unit="mmHg" />
      </div>
      <Field label="Pulse" value={f("pulse")} onChange={v => set("pulse", v)} placeholder="72" unit="bpm" />
      {f("systolic") && f("diastolic") && (
        <div className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[12px] text-[#aaa]">
          {parseInt(f("systolic")) >= 180 || parseInt(f("diastolic")) >= 110 ? "⚠ Hypertensive Crisis — refer immediately"
           : parseInt(f("systolic")) >= 140 || parseInt(f("diastolic")) >= 90 ? "Hypertension Stage 2"
           : parseInt(f("systolic")) >= 130 || parseInt(f("diastolic")) >= 80 ? "Hypertension Stage 1"
           : parseInt(f("systolic")) >= 120 ? "Elevated"
           : "Normal"}
        </div>
      )}
    </div>
  );
}

function VisionForm({ data, onChange }: { data: TestData; onChange: (d: TestData) => void }) {
  const f = (k: string) => data.data[k] ?? "";
  const set = (k: string, v: string) => onChange({ ...data, data: { ...data.data, [k]: v } });
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-[#555]">Manual Snellen chart — record results per eye.</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Right Eye (Distance)" value={f("od_distance")} onChange={v => set("od_distance", v)} placeholder="6/6" />
        <Field label="Left Eye (Distance)" value={f("os_distance")} onChange={v => set("os_distance", v)} placeholder="6/6" />
        <Field label="Right Eye (Near)" value={f("od_near")} onChange={v => set("od_near", v)} placeholder="N5" />
        <Field label="Left Eye (Near)" value={f("os_near")} onChange={v => set("os_near", v)} placeholder="N5" />
      </div>
      <Field label="Colour Vision (Ishihara)" value={f("colour")} onChange={v => set("colour", v)} placeholder="Normal / Defective" />
      <Field label="Corrective Lenses" value={f("lenses")} onChange={v => set("lenses", v)} placeholder="None / Glasses / Contact lenses" />
    </div>
  );
}

function UrineForm({ data, onChange }: { data: TestData; onChange: (d: TestData) => void }) {
  const f = (k: string) => data.data[k] ?? "";
  const set = (k: string, v: string) => onChange({ ...data, data: { ...data.data, [k]: v } });
  const analytes = ["Glucose", "Protein", "Blood", "Nitrites", "Leukocytes", "pH", "Ketones", "Bilirubin"];
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-[#555]">Dipstick urinalysis results.</p>
      <div className="grid grid-cols-2 gap-3">
        {analytes.map(a => (
          <Field key={a} label={a} value={f(a.toLowerCase())} onChange={v => set(a.toLowerCase(), v)} placeholder="Negative" />
        ))}
      </div>
    </div>
  );
}

function AudioForm({ data, onChange }: { data: TestData; onChange: (d: TestData) => void }) {
  const FREQS = [500, 1000, 2000, 3000, 4000, 6000, 8000];
  const get = (ear: string, freq: number) => data.data[`${ear}_${freq}`] ?? "";
  const set = (ear: string, freq: number, v: string) => onChange({ ...data, data: { ...data.data, [`${ear}_${freq}`]: v } });
  return (
    <div className="space-y-4">
      {(["right", "left"] as const).map(ear => (
        <div key={ear}>
          <p className="text-[12px] text-[#aaa] font-medium mb-2 capitalize">{ear} Ear (dB HL)</p>
          <div className="grid grid-cols-7 gap-1">
            {FREQS.map(f => (
              <div key={f}>
                <p className="text-[10px] text-[#555] text-center mb-1">{f >= 1000 ? `${f / 1000}k` : f}</p>
                <input
                  value={get(ear, f)}
                  onChange={e => set(ear, f, e.target.value)}
                  placeholder="—"
                  className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded px-1 py-1.5 text-[12px] text-white text-center focus:outline-none focus:border-[#333]"
                />
              </div>
            ))}
          </div>
        </div>
      ))}
      <Audiogram data={data.data} />
    </div>
  );
}

function SpiroForm({ data, onChange }: { data: TestData; onChange: (d: TestData) => void }) {
  const f = (k: string) => data.data[k] ?? "";
  const set = (k: string, v: string) => {
    const updated = { ...data.data, [k]: v };
    const fvc = parseFloat(updated.fvc); const fev1 = parseFloat(updated.fev1);
    if (fvc && fev1) updated.ratio = ((fev1 / fvc) * 100).toFixed(1);
    onChange({ ...data, data: updated });
  };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <Field label="FVC" value={f("fvc")} onChange={v => set("fvc", v)} placeholder="4.50" unit="L" />
        <Field label="FEV1" value={f("fev1")} onChange={v => set("fev1", v)} placeholder="3.80" unit="L" />
        <div>
          <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">FEV1/FVC</label>
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white">{f("ratio") ? `${f("ratio")}%` : "—"}</div>
          </div>
        </div>
        <Field label="FEF 25-75%" value={f("fef2575")} onChange={v => set("fef2575", v)} placeholder="3.20" unit="L/s" />
        <Field label="PEF" value={f("pef")} onChange={v => set("pef", v)} placeholder="8.50" unit="L/s" />
        <Field label="MVV" value={f("mvv")} onChange={v => set("mvv", v)} placeholder="120" unit="L/min" />
      </div>
      {f("ratio") && (
        <div className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[12px] text-[#aaa]">
          {parseFloat(f("ratio")) < 70 ? "⚠ FEV1/FVC < 70% — possible obstruction" : parseFloat(f("fvc")) < 80 ? "⚠ FVC reduced — possible restriction" : "Pattern: Normal"}
        </div>
      )}
      <SpirometryChart data={data.data} />
    </div>
  );
}

// ── Main clinic page ──────────────────────────────────────────────────────────
export default function ClinicPage({ sessionId, appointmentId, nav }: {
  sessionId: string; appointmentId: string; nav: (p: Page) => void;
}) {
  const [results, setResults] = useState<ResultsMap>({});
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [showCert, setShowCert] = useState(false);
  const [certForm, setCertForm] = useState({ fitness_status: "" as FitnessStatus | "", restrictions: "", remarks: "", nurse_name: "", valid_until: "" });
  const [nurseSignature, setNurseSignature] = useState<string | null>(null);
  const [issuing, setIssuing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [worker, setWorker] = useState<{ first_name: string; last_name: string; id_number: string } | null>(null);

  const load = useCallback(async () => {
    const raw = await window.api.getResults(appointmentId);
    const map: ResultsMap = {};
    for (const r of raw as Array<{ test_type: TestType; status: ResultStatus | null; notes: string; data: string }>) {
      map[r.test_type] = { status: r.status, notes: r.notes ?? "", data: r.data ? JSON.parse(r.data) : {} };
    }
    setResults(map);
    setLoading(false);
  }, [appointmentId]);

  useEffect(() => {
    // Load worker info from session appointments
    window.api.getAppointments(sessionId).then((apts) => {
      const apt = (apts as Array<{ id: string; first_name: string; last_name: string; id_number: string }>).find(a => a.id === appointmentId);
      if (apt) setWorker({ first_name: apt.first_name, last_name: apt.last_name, id_number: apt.id_number });
    });
    window.api.updateAppointmentStatus(appointmentId, "in_progress");
    load();
  }, [appointmentId, sessionId, load]);

  function getOrInit(t: TestType): TestData {
    return results[t] ?? { status: null, notes: "", data: {} };
  }

  function updateTest(t: TestType, d: TestData) {
    setResults(r => ({ ...r, [t]: d }));
  }

  const currentTest = TEST_STEPS[step];
  const currentData = getOrInit(currentTest);
  const allDone = TEST_STEPS.every(t => results[t]?.status);

  async function saveAndNext() {
    setSaving(true);
    await window.api.upsertResult(appointmentId, currentTest, {
      status: currentData.status,
      notes: currentData.notes,
      data: currentData.data,
    });
    setSaving(false);
    if (step < TEST_STEPS.length - 1) setStep(s => s + 1);
    else setShowCert(true);
  }

  async function issueCertificate() {
    if (!certForm.fitness_status || !nurseSignature) return;
    setIssuing(true);
    const session = await window.api.getSession(sessionId) as { company_id: string; id: string };
    const apts = await window.api.getAppointments(sessionId) as Array<{ id: string; worker_id: string }>;
    const apt = apts.find(a => a.id === appointmentId);
    await window.api.issueCert({
      appointment_id: appointmentId,
      worker_id: apt?.worker_id,
      company_id: session.company_id,
      session_id: sessionId,
      fitness_status: certForm.fitness_status,
      restrictions: certForm.restrictions,
      remarks: certForm.remarks,
      nurse_name: certForm.nurse_name,
      nurse_signature: nurseSignature,
      valid_until: certForm.valid_until,
    });
    setIssuing(false);
    nav({ name: "session", id: sessionId });
  }

  if (loading) return <div className="flex items-center justify-center h-full"><Loader2 className="w-5 h-5 text-[#555] animate-spin" /></div>;

  return (
    <div className="h-full flex flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-4 px-6 py-3 border-b border-[#1a1a1a] flex-shrink-0">
        <button onClick={() => nav({ name: "session", id: sessionId })} className="text-[#555] hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <p className="text-[14px] font-medium text-white">{worker ? `${worker.first_name} ${worker.last_name}` : "Worker"}</p>
          <p className="text-[12px] text-[#555]">{worker?.id_number}</p>
        </div>
        {allDone && !showCert && (
          <button onClick={() => setShowCert(true)} className="flex items-center gap-2 px-3 py-1.5 text-[13px] bg-green-500 text-white font-medium rounded-md hover:bg-green-400 transition-colors">
            <Award className="w-3.5 h-3.5" /> Issue Certificate
          </button>
        )}
      </div>

      {/* Step pills */}
      <div className="flex items-center gap-1.5 px-6 py-3 border-b border-[#1a1a1a] overflow-x-auto flex-shrink-0">
        {TEST_STEPS.map((t, i) => {
          const done = !!results[t]?.status;
          const active = i === step && !showCert;
          const Icon = TEST_META[t].icon;
          return (
            <button
              key={t}
              onClick={() => { setShowCert(false); setStep(i); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors flex-shrink-0 ${
                active ? "bg-white text-black" : done ? "bg-green-400/10 text-green-400 border border-green-400/20" : "bg-[#1a1a1a] text-[#666] hover:bg-[#222] hover:text-white"
              }`}
            >
              {done && !active ? <Check className="w-3 h-3" /> : <Icon className="w-3 h-3" />}
              {TEST_META[t].label}
            </button>
          );
        })}
        <ChevronRight className="w-4 h-4 text-[#333] flex-shrink-0 mx-1" />
        <button
          onClick={() => setShowCert(true)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors flex-shrink-0 ${
            showCert ? "bg-white text-black" : "bg-[#1a1a1a] text-[#666] hover:bg-[#222] hover:text-white"
          }`}
        >
          <Award className="w-3 h-3" /> Certificate
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {showCert ? (
          <CertificateForm
            certForm={certForm}
            setCertForm={setCertForm}
            nurseSignature={nurseSignature}
            setNurseSignature={setNurseSignature}
            onIssue={issueCertificate}
            issuing={issuing}
          />
        ) : (
          <div className="max-w-2xl space-y-6">
            <div className="flex items-center gap-3">
              {(() => { const Icon = TEST_META[currentTest].icon; return <Icon className="w-5 h-5 text-[#555]" />; })()}
              <h2 className="text-[16px] font-semibold text-white">{TEST_META[currentTest].label}</h2>
            </div>

            {/* Test-specific form */}
            {currentTest === "general"        && <GeneralForm      data={currentData} onChange={d => updateTest(currentTest, d)} />}
            {currentTest === "height_weight"  && <HeightWeightForm data={currentData} onChange={d => updateTest(currentTest, d)} />}
            {currentTest === "blood_pressure" && <BPForm           data={currentData} onChange={d => updateTest(currentTest, d)} />}
            {currentTest === "vision"         && <VisionForm       data={currentData} onChange={d => updateTest(currentTest, d)} />}
            {currentTest === "urine"          && <UrineForm        data={currentData} onChange={d => updateTest(currentTest, d)} />}
            {currentTest === "audiometry"     && <AudioForm        data={currentData} onChange={d => updateTest(currentTest, d)} />}
            {currentTest === "spirometry"     && <SpiroForm        data={currentData} onChange={d => updateTest(currentTest, d)} />}

            {/* Result status */}
            <div>
              <p className="text-[11px] text-[#555] mb-2 uppercase tracking-wide">Result</p>
              <div className="flex gap-2 flex-wrap">
                {STATUS_OPTS.map(o => (
                  <button
                    key={o.value}
                    onClick={() => updateTest(currentTest, { ...currentData, status: o.value })}
                    className={`px-3 py-1.5 rounded-md text-[12px] font-medium border transition-colors ${
                      currentData.status === o.value ? o.color : "border-[#2a2a2a] text-[#666] hover:border-[#444] hover:text-white"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">Notes</label>
              <textarea
                value={currentData.notes}
                onChange={e => updateTest(currentTest, { ...currentData, notes: e.target.value })}
                rows={2}
                placeholder="Additional observations…"
                className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white placeholder:text-[#444] focus:outline-none focus:border-[#333] resize-none"
              />
            </div>

            {/* Nav buttons */}
            <div className="flex items-center gap-3 pt-2">
              {step > 0 && (
                <button onClick={() => setStep(s => s - 1)} className="px-4 py-2 text-[13px] text-[#666] border border-[#2a2a2a] rounded-md hover:border-[#444] hover:text-white transition-colors">
                  ← Back
                </button>
              )}
              <button
                onClick={saveAndNext}
                disabled={!currentData.status || saving}
                className="flex items-center gap-2 px-5 py-2 bg-white text-black text-[13px] font-medium rounded-md hover:bg-[#e5e5e5] disabled:opacity-40 transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? "Saving…" : step < TEST_STEPS.length - 1 ? "Save & Next →" : "Save & Issue Certificate"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Certificate form ──────────────────────────────────────────────────────────
function CertificateForm({ certForm, setCertForm, nurseSignature, setNurseSignature, onIssue, issuing }: {
  certForm: { fitness_status: FitnessStatus | ""; restrictions: string; remarks: string; nurse_name: string; valid_until: string };
  setCertForm: React.Dispatch<React.SetStateAction<typeof certForm>>;
  nurseSignature: string | null;
  setNurseSignature: (s: string | null) => void;
  onIssue: () => void;
  issuing: boolean;
}) {
  return (
    <div className="max-w-xl space-y-6">
      <div className="flex items-center gap-3">
        <Award className="w-5 h-5 text-[#555]" />
        <h2 className="text-[16px] font-semibold text-white">Issue Certificate of Fitness</h2>
      </div>

      <div className="space-y-4">
        <div>
          <p className="text-[11px] text-[#555] mb-2 uppercase tracking-wide">Fitness Determination *</p>
          <div className="grid grid-cols-2 gap-2">
            {FITNESS_OPTS.map(o => (
              <button
                key={o.value}
                onClick={() => setCertForm(f => ({ ...f, fitness_status: o.value }))}
                className={`px-4 py-3 rounded-lg text-[13px] font-medium border transition-colors text-left ${
                  certForm.fitness_status === o.value ? o.color : "border-[#2a2a2a] text-[#666] hover:border-[#444] hover:text-white"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">Valid Until</label>
          <input type="date" value={certForm.valid_until} onChange={e => setCertForm(f => ({ ...f, valid_until: e.target.value }))} className="bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white focus:outline-none focus:border-[#333]" />
        </div>

        <div>
          <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">Restrictions / Conditions</label>
          <input value={certForm.restrictions} onChange={e => setCertForm(f => ({ ...f, restrictions: e.target.value }))} placeholder="e.g. No heavy machinery" className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white placeholder:text-[#444] focus:outline-none focus:border-[#333]" />
        </div>

        <div>
          <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">Remarks</label>
          <textarea value={certForm.remarks} onChange={e => setCertForm(f => ({ ...f, remarks: e.target.value }))} rows={2} placeholder="Additional remarks for the certificate…" className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white placeholder:text-[#444] focus:outline-none focus:border-[#333] resize-none" />
        </div>

        <div>
          <label className="block text-[11px] text-[#555] mb-1 uppercase tracking-wide">Nurse / Clinician Name *</label>
          <input value={certForm.nurse_name} onChange={e => setCertForm(f => ({ ...f, nurse_name: e.target.value }))} placeholder="Sr. N. Dlamini" className="w-full bg-[#0a0a0a] border border-[#1f1f1f] rounded-md px-3 py-2 text-[13px] text-white placeholder:text-[#444] focus:outline-none focus:border-[#333]" />
        </div>

        <div>
          <p className="text-[11px] text-[#555] mb-2 uppercase tracking-wide">Nurse Signature *</p>
          <SignaturePad value={nurseSignature} onChange={setNurseSignature} />
        </div>
      </div>

      <button
        onClick={onIssue}
        disabled={!certForm.fitness_status || !nurseSignature || !certForm.nurse_name || issuing}
        className="flex items-center gap-2 px-6 py-2.5 bg-white text-black text-[13px] font-medium rounded-md hover:bg-[#e5e5e5] disabled:opacity-40 transition-colors"
      >
        <Award className="w-4 h-4" />
        {issuing ? "Issuing…" : "Issue Certificate of Fitness"}
      </button>
    </div>
  );
}
