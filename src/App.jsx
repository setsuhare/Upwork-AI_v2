import { useState, useEffect, useRef } from "react";

const TABS = [
  { id: "profil",    emoji: "🧑‍💻", label: "Cek Profil",     sub: "profil lo udah oke?" },
  { id: "proposal",  emoji: "📨",  label: "Review Proposal", sub: "proposal lo worth it gak?" },
  { id: "jobdetail", emoji: "🎯",  label: "Bedah Job Post",  sub: "biar 95% klien tertarik" },
  { id: "strategi",  emoji: "🚀",  label: "Plan 90 Hari",    sub: "roadmap dapetin klien" },
];

// max_tokens per tab — jobdetail butuh paling banyak karena ada proposal panjang
const MAX_TOKENS = { profil: 2000, proposal: 2000, jobdetail: 4000, strategi: 2000 };

const C = {
  lime: "#c8ff00", pink: "#ff3cac", blue: "#38bdf8", purple: "#a855f7",
  orange: "#fb923c", bg: "#0c0c10", card: "#13131a", border: "#1f1f2e",
};

const SYSTEM = `Kamu adalah konsultan Upwork expert. Kamu WAJIB membalas HANYA dengan satu JSON object yang valid. DILARANG menambahkan teks apapun di luar JSON — tidak ada penjelasan, tidak ada backtick, tidak ada komentar, tidak ada markdown. Karakter pertama output harus { dan karakter terakhir harus }.`;

// ─── PROMPTS ────────────────────────────────────────────────────────────────

function promptProfil(p) {
  return `Analisis profil Upwork ini. Balas HANYA dengan JSON valid sesuai template di bawah.

DATA PROFIL:
- Title: ${p.title || "belum diisi"}
- Niche: ${p.niche || "belum diisi"}
- Overview: ${p.overview || "belum diisi"}
- JSS: ${p.jss || "0"}%
- Total Earned: $${p.totalEarned || "0"}
- Hourly Rate: $${p.hourlyRate || "0"}/hr
- Completed Jobs: ${p.completedJobs || "0"}
- Proposals Sent: ${p.proposalsSent || "0"}
- Hire Rate: ${p.hireRate || "0"}%
- Skills: ${p.skills || "belum diisi"}

Isi template JSON ini persis (ganti semua nilai string/angka, jangan ubah key):
{
  "skor_keseluruhan": 75,
  "ringkasan": "ringkasan kondisi profil dalam 2-3 kalimat",
  "kekuatan": ["kekuatan 1", "kekuatan 2", "kekuatan 3"],
  "masalah_kritis": [
    {"masalah": "masalah utama", "dampak": "dampak ke klien", "solusi": "cara fix spesifik"}
  ],
  "optimasi_headline": "headline baru yang lebih menarik",
  "optimasi_bio": "paragraf pembuka bio yang lebih kuat",
  "rekomendasi_rate": "strategi pricing yang tepat",
  "quick_wins": ["aksi cepat 1", "aksi cepat 2", "aksi cepat 3"],
  "proyeksi": "proyeksi jika semua dijalankan dalam 30-60 hari"
}`;
}

function promptProposal(jobPost, proposal) {
  return `Analisis proposal vs job post Upwork ini. Balas HANYA dengan JSON valid sesuai template.

JOB POST KLIEN:
${jobPost || "(tidak diisi)"}

PROPOSAL YANG DIKIRIM:
${proposal || "(tidak diisi)"}

Isi template JSON ini persis:
{
  "skor_proposal": 70,
  "verdict": "SEDANG",
  "kemungkinan_menang": "30%",
  "hook_analisis": "penilaian kalimat pembuka proposal",
  "kekurangan": ["kekurangan 1", "kekurangan 2", "kekurangan 3"],
  "kelebihan": ["kelebihan 1", "kelebihan 2"],
  "proposal_rewrite": "versi proposal yang lebih baik dan siap kirim",
  "tips_followup": "tips setelah proposal dikirim",
  "red_flags_job": ["peringatan dari job post ini jika ada"]
}`;
}

function promptJobDetail(jd) {
  return `Kamu adalah copywriter dan psikolog klien Upwork expert. Bedah job post ini secara mendalam. Hasilkan senjata-senjata proposal yang akan membuat klien hampir pasti memilih freelancer ini. Balas HANYA dengan JSON valid sesuai template.

JOB POST KLIEN:
${jd.post || "(belum diisi)"}

SKILL & PENGALAMAN FREELANCER:
${jd.mySkills || "(belum diisi)"}

RATE FREELANCER: $${jd.myRate || "?"}/hr

Isi template JSON ini persis (semua field wajib diisi):
{
  "skor_peluang": 80,
  "insight_kompetitor": "apa yang freelancer lain biasanya kirim dan cara membedakan diri",
  "psikologi_klien": {
    "pain_point_utama": "masalah terbesar klien dari job post ini",
    "ketakutan_klien": "apa yang paling ditakuti klien dari freelancer",
    "keinginan_tersembunyi": "apa yang klien inginkan tapi tidak tertulis",
    "tipe_klien": "karakteristik klien ini"
  },
  "hook_pembuka": [
    {"hook": "kalimat pembuka versi 1 - sentuh pain point langsung", "alasan": "kenapa efektif"},
    {"hook": "kalimat pembuka versi 2 - tunjukkan hasil spesifik", "alasan": "kenapa efektif"},
    {"hook": "kalimat pembuka versi 3 - pendekatan empati", "alasan": "kenapa efektif"}
  ],
  "poin_wajib_proposal": [
    {"poin": "poin wajib 1", "contoh_kalimat": "contoh kalimat konkret", "alasan": "kenapa klien ini merespons positif"},
    {"poin": "poin wajib 2", "contoh_kalimat": "contoh kalimat konkret", "alasan": "kenapa klien ini merespons positif"},
    {"poin": "poin wajib 3", "contoh_kalimat": "contoh kalimat konkret", "alasan": "kenapa klien ini merespons positif"}
  ],
  "kata_ajaib": ["frasa 1", "frasa 2", "frasa 3", "frasa 4", "frasa 5"],
  "pertanyaan_cerdas": [
    {"pertanyaan": "pertanyaan yang menunjukkan pemahaman mendalam", "efek": "kesan yang ditinggalkan"},
    {"pertanyaan": "pertanyaan kedua yang relevan", "efek": "kesan yang ditinggalkan"}
  ],
  "hal_yang_jangan_ditulis": ["kesalahan fatal 1", "kesalahan fatal 2", "kesalahan fatal 3"],
  "negosiasi_rate": "strategi negosiasi rate agar tidak ditolak klien ini",
  "proposal_siap_kirim": "tulis proposal LENGKAP yang siap dikirim. Personal, tidak generic, hook kuat di awal, tunjukkan pemahaman masalah klien, bukti relevan, CTA soft tapi efektif. Minimal 150 kata."
}`;
}

function promptStrategi(p) {
  return `Buat strategi 90 hari untuk freelancer Upwork ini. Balas HANYA dengan JSON valid sesuai template.

DATA FREELANCER:
- Niche: ${p.niche || "belum diisi"}
- JSS: ${p.jss || "0"}%
- Hourly Rate: $${p.hourlyRate || "0"}/hr
- Hire Rate: ${p.hireRate || "0"}%
- Completed Jobs: ${p.completedJobs || "0"}
- Skills: ${p.skills || "belum diisi"}

Isi template JSON ini persis:
{
  "diagnosis": "diagnosa situasi freelancer saat ini",
  "strategi_30_hari": {
    "fokus": "fokus utama 30 hari pertama",
    "aksi": ["aksi konkret 1", "aksi konkret 2", "aksi konkret 3"]
  },
  "strategi_60_hari": {
    "fokus": "fokus utama hari 31-60",
    "aksi": ["aksi konkret 1", "aksi konkret 2", "aksi konkret 3"]
  },
  "strategi_90_hari": {
    "fokus": "fokus utama hari 61-90",
    "aksi": ["aksi konkret 1", "aksi konkret 2", "aksi konkret 3"]
  },
  "kata_kunci_profile": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "red_flags_hindari": ["hal yang harus dihindari 1", "hal yang harus dihindari 2"],
  "benchmark_sukses": "target KPI realistis dalam 90 hari",
  "diferensiasi": "cara membedakan diri dari kompetitor di niche ini"
}`;
}

// ─── JSON EXTRACTOR ─────────────────────────────────────────────────────────

function extractJSON(text) {
  const t = text.trim();
  // 1. direct parse
  try { return JSON.parse(t); } catch {}
  // 2. strip markdown fences
  const stripped = t.replace(/^```(?:json)?|```$/gm, "").trim();
  try { return JSON.parse(stripped); } catch {}
  // 3. find first { to last }
  const s = t.indexOf("{"), e = t.lastIndexOf("}");
  if (s !== -1 && e > s) {
    try { return JSON.parse(t.slice(s, e + 1)); } catch {}
  }
  throw new Error("Response bukan JSON valid. Coba lagi.");
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────

export default function App() {
  const [tab, setTab] = useState("profil");
  const [profile, setProfile] = useState({
    title: "", overview: "", jss: "", totalEarned: "",
    proposalsSent: "", hireRate: "", niche: "", skills: "",
    hourlyRate: "", completedJobs: "",
  });
  const [proposal, setProposal] = useState("");
  const [jobPost, setJobPost]   = useState("");
  const [jobDetail, setJobDetail] = useState({ post: "", mySkills: "", myRate: "" });
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [dots, setDots]       = useState(".");
  const resultRef = useRef(null);

  useEffect(() => {
    if (!loading) return;
    const id = setInterval(() => setDots(d => d.length >= 3 ? "." : d + "."), 500);
    return () => clearInterval(id);
  }, [loading]);

  useEffect(() => {
    if (result && resultRef.current) {
      setTimeout(() => resultRef.current.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    }
  }, [result]);

  const hp  = (k, v) => setProfile(p => ({ ...p, [k]: v }));
  const hjd = (k, v) => setJobDetail(p => ({ ...p, [k]: v }));

  const getPrompt = () => {
    if (tab === "profil")    return promptProfil(profile);
    if (tab === "proposal")  return promptProposal(jobPost, proposal);
    if (tab === "jobdetail") return promptJobDetail(jobDetail);
    return promptStrategi(profile);
  };

  const analyze = async () => {
    setLoading(true); setResult(null); setError("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: MAX_TOKENS[tab],
          system: SYSTEM,
          messages: [{ role: "user", content: getPrompt() }],
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(`API ${res.status}: ${err?.error?.message || res.statusText}`);
      }
      const data = await res.json();
      if (data.stop_reason === "max_tokens") {
        throw new Error("Response terpotong (terlalu panjang). Coba lagi — Claude akan menyingkat jawabannya.");
      }
      const raw = data.content?.map(c => c.text || "").join("") || "";
      if (!raw) throw new Error("Response kosong dari API.");
      setResult(extractJSON(raw));
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  };

  const TAB_LABELS = { profil: "Cek Profil", proposal: "Review Proposal", jobdetail: "Bedah Job Post", strategi: "Buat Strategi" };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'DM Sans','Segoe UI',sans-serif", color: "#e2e8f0", overflowX: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,700;0,9..40,900&family=Space+Mono:wght@700&display=swap');
        * { box-sizing: border-box; }
        input, textarea { transition: border-color .2s, box-shadow .2s; }
        input:focus, textarea:focus { outline: none !important; border-color: ${C.lime} !important; box-shadow: 0 0 0 3px ${C.lime}22 !important; }
        .tbtn { transition: all .2s cubic-bezier(.4,0,.2,1); cursor: pointer; }
        .tbtn:hover { transform: translateY(-2px); }
        .cbtn { transition: all .2s; }
        .cbtn:hover:not(:disabled) { transform: translateY(-2px); filter: brightness(1.08); }
        .cbtn:active:not(:disabled) { transform: scale(.97); }
        .fu { animation: fu .4s ease both; }
        @keyframes fu { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
        .pill { display: inline-block; padding: 4px 12px; border-radius: 99px; font-size: 12px; font-weight: 700; }
        ::-webkit-scrollbar { width: 5px; } ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 3px; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {/* Header */}
      <div style={{ padding: "15px 22px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, background: `${C.bg}f0`, backdropFilter: "blur(16px)", zIndex: 100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: `linear-gradient(135deg,${C.lime},#00e5ff)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>💼</div>
          <div>
            <div style={{ fontFamily: "'Space Mono',monospace", fontWeight: 700, fontSize: 13, color: "#fff" }}>upwork<span style={{ color: C.lime }}>ai</span></div>
            <div style={{ fontSize: 10, color: "#334155", letterSpacing: 1 }}>by claude ✦</div>
          </div>
        </div>
        <span className="pill" style={{ background: `${C.lime}18`, color: C.lime, border: `1px solid ${C.lime}40` }}>beta 🔥</span>
      </div>

      {/* Hero */}
      <div style={{ textAlign: "center", padding: "36px 20px 24px", maxWidth: 560, margin: "0 auto" }}>
        <div style={{ fontSize: 11, color: C.pink, fontWeight: 700, letterSpacing: 2, marginBottom: 10, textTransform: "uppercase" }}>✦ ai buat freelancer serius ✦</div>
        <h1 style={{ fontSize: "clamp(24px,5vw,40px)", fontWeight: 900, lineHeight: 1.15, margin: "0 0 12px", background: `linear-gradient(120deg,#fff 0%,${C.lime} 55%,#00e5ff 100%)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          Profil Upwork lo bisa<br />jauh lebih cuan 🤑
        </h1>
        <p style={{ color: "#475569", fontSize: 14, lineHeight: 1.7, margin: 0 }}>Isi data → Claude analisis → dapet rekomendasi actionable</p>
      </div>

      <div style={{ maxWidth: 740, margin: "0 auto", padding: "0 16px 64px" }}>

        {/* Tabs — 2x2 grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9, marginBottom: 20 }}>
          {TABS.map(t => {
            const on = tab === t.id;
            return (
              <button key={t.id} className="tbtn" onClick={() => { setTab(t.id); setResult(null); setError(""); }}
                style={{ background: on ? `linear-gradient(135deg,${C.lime}18,${C.blue}0a)` : C.card, border: `1.5px solid ${on ? C.lime : C.border}`, borderRadius: 14, padding: "13px 12px", textAlign: "left", boxShadow: on ? `0 0 18px ${C.lime}22` : "none" }}>
                <div style={{ fontSize: 20, marginBottom: 4 }}>{t.emoji}</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: on ? C.lime : "#e2e8f0", marginBottom: 2 }}>{t.label}</div>
                <div style={{ fontSize: 11, color: "#334155" }}>{t.sub}</div>
              </button>
            );
          })}
        </div>

        {/* Form card */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 18, padding: "24px 20px", marginBottom: 16 }}>

          {/* ── PROFIL ── */}
          {tab === "profil" && <>
            <SL emoji="📋" text="Isi data profil Upwork lo" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <F label="Headline / Title"         ph="e.g. Full Stack Dev | React Expert"        val={profile.title}        set={v => hp("title", v)} />
              <F label="Niche lo apa?"             ph="e.g. Web Dev, Copywriting, Design"         val={profile.niche}        set={v => hp("niche", v)} />
              <F label="Job Success Score (%)"     ph="e.g. 92"                                   val={profile.jss}          set={v => hp("jss", v)} />
              <F label="Hourly Rate ($)"           ph="e.g. 25"                                   val={profile.hourlyRate}   set={v => hp("hourlyRate", v)} />
              <F label="Total Earned ($)"          ph="e.g. 5000"                                 val={profile.totalEarned}  set={v => hp("totalEarned", v)} />
              <F label="Completed Jobs"            ph="e.g. 20"                                   val={profile.completedJobs} set={v => hp("completedJobs", v)} />
              <F label="Proposals Terkirim"        ph="e.g. 50"                                   val={profile.proposalsSent} set={v => hp("proposalsSent", v)} />
              <F label="Hire Rate (%)"             ph="e.g. 10"                                   val={profile.hireRate}     set={v => hp("hireRate", v)} />
              <div style={{ gridColumn: "1/-1" }}><F label="Skills (pisah koma)" ph="e.g. React, Node.js, MongoDB, Figma" val={profile.skills} set={v => hp("skills", v)} /></div>
              <div style={{ gridColumn: "1/-1" }}><F label="Overview / Bio profil" ph="Paste bio profil Upwork lo di sini..." val={profile.overview} set={v => hp("overview", v)} multi rows={5} /></div>
            </div>
          </>}

          {/* ── PROPOSAL ── */}
          {tab === "proposal" && <>
            <SL emoji="📨" text="Paste job post & proposal lo" />
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <F label="Job Post dari klien"              ph="Copy-paste deskripsi job dari Upwork..."  val={jobPost}  set={setJobPost} multi rows={6} />
              <F label="Proposal yang lo kirim / mau kirim" ph="Tulis atau paste proposal lo di sini..." val={proposal} set={setProposal} multi rows={8} />
            </div>
            <InfoBox color={C.blue} text="Makin lengkap data-nya, makin akurat analisisnya. Claude kasih versi rewrite proposal yang siap kirim juga!" />
          </>}

          {/* ── JOB DETAIL ── */}
          {tab === "jobdetail" && <>
            <SL emoji="🎯" text="Paste job post — Claude bedah habis-habisan" />
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <F label="Job Post dari klien (wajib — paste selengkap mungkin)" ph="Copy-paste FULL deskripsi job post dari Upwork. Makin lengkap makin bagus..." val={jobDetail.post} set={v => hjd("post", v)} multi rows={9} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <F label="Skill & pengalaman lo yang relevan" ph="e.g. 3 tahun React, pernah bikin e-commerce, portfolio link..." val={jobDetail.mySkills} set={v => hjd("mySkills", v)} multi rows={4} />
                <F label="Rate lo ($/hr)" ph="e.g. 25" val={jobDetail.myRate} set={v => hjd("myRate", v)} />
              </div>
            </div>
            <InfoBox color={C.pink} text="Claude bakal bedah psikologi klien, kasih 3 versi hook, kata-kata ajaib, pertanyaan cerdas buat impress klien, dan proposal lengkap siap kirim — semua personal buat job post ini." />
          </>}

          {/* ── STRATEGI ── */}
          {tab === "strategi" && <>
            <SL emoji="🗺️" text="Isi dulu biar strateginya personal" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <F label="Niche / Spesialisasi" ph="e.g. Web Development"  val={profile.niche}        set={v => hp("niche", v)} />
              <F label="JSS (%)"              ph="e.g. 90"               val={profile.jss}          set={v => hp("jss", v)} />
              <F label="Hourly Rate ($)"      ph="e.g. 20"               val={profile.hourlyRate}   set={v => hp("hourlyRate", v)} />
              <F label="Hire Rate (%)"        ph="e.g. 8"                val={profile.hireRate}     set={v => hp("hireRate", v)} />
              <F label="Completed Jobs"       ph="e.g. 15"               val={profile.completedJobs} set={v => hp("completedJobs", v)} />
              <F label="Skills Utama"         ph="e.g. React, Python"    val={profile.skills}       set={v => hp("skills", v)} />
            </div>
            <InfoBox color={C.purple} text="Pro tip: isi tab Cek Profil dulu biar Claude bisa kasih strategi yang lebih detail dan personal." />
          </>}
        </div>

        {/* CTA Button */}
        <button className="cbtn" onClick={analyze} disabled={loading}
          style={{ width: "100%", padding: "16px", background: loading ? C.card : `linear-gradient(135deg,${C.lime},#00e5ff)`, border: loading ? `2px solid ${C.border}` : "none", borderRadius: 14, color: loading ? "#334155" : "#0c0c10", fontFamily: "'DM Sans',sans-serif", fontWeight: 900, fontSize: 15, cursor: loading ? "not-allowed" : "pointer", marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, boxShadow: loading ? "none" : `0 0 24px ${C.lime}30` }}>
          {loading
            ? <><span style={{ display: "inline-block", animation: "spin 1s linear infinite", fontSize: 18 }}>⟳</span><span>Claude lagi mikir{dots}</span></>
            : <><span>⚡</span><span>Analisis Sekarang — {TAB_LABELS[tab]}</span></>}
        </button>

        {/* Error */}
        {error && (
          <div style={{ background: `${C.pink}15`, border: `1px solid ${C.pink}45`, borderRadius: 12, padding: "13px 16px", color: C.pink, fontSize: 13, marginBottom: 18, lineHeight: 1.6 }}>
            😭 {error}
          </div>
        )}

        {/* ══════════════════════════════════════════════
            RESULTS
        ══════════════════════════════════════════════ */}
        {result && (
          <div ref={resultRef} style={{ display: "flex", flexDirection: "column", gap: 13 }}>

            {/* ── PROFIL RESULTS ── */}
            {tab === "profil" && <>
              <ScoreCard score={result.skor_keseluruhan} label="Skor Profil" summary={result.ringkasan} />
              {result.kekuatan?.length > 0 && <RC emoji="✅" title="Yang udah bagus" acc={C.lime}>{result.kekuatan.map((k,i) => <BR key={i} text={k} color={C.lime} icon="↗" />)}</RC>}
              {result.masalah_kritis?.length > 0 && (
                <RC emoji="🚨" title="Yang perlu diperbaiki ASAP" acc={C.pink}>
                  {result.masalah_kritis.map((m,i) => (
                    <div key={i} style={{ background: "#0c0c10", borderRadius: 11, padding: 14, marginBottom: 9, borderLeft: `3px solid ${C.pink}` }}>
                      <div style={{ fontWeight: 800, color: "#fff", marginBottom: 4, fontSize: 13 }}>😬 {m.masalah}</div>
                      <div style={{ fontSize: 12, color: "#475569", marginBottom: 6 }}>Dampak: {m.dampak}</div>
                      <div style={{ fontSize: 13, color: C.lime, fontWeight: 600 }}>→ Fix: {m.solusi}</div>
                    </div>
                  ))}
                </RC>
              )}
              {result.optimasi_headline && <RC emoji="✏️" title="Headline baru yang lebih nendang" acc={C.blue}><div style={{ background: "#0c0c10", borderRadius: 11, padding: 14, color: C.blue, fontSize: 15, fontWeight: 700, fontStyle: "italic", lineHeight: 1.6 }}>"{result.optimasi_headline}"</div></RC>}
              {result.optimasi_bio && <RC emoji="📝" title="Pembuka bio yang bikin klien kepo" acc={C.blue}><div style={{ background: "#0c0c10", borderRadius: 11, padding: 14, color: "#cbd5e1", fontSize: 14, lineHeight: 1.9 }}>{result.optimasi_bio}</div></RC>}
              {result.rekomendasi_rate && <RC emoji="💰" title="Strategi rate" acc={C.orange}><div style={{ background: "#0c0c10", borderRadius: 11, padding: 14, color: "#cbd5e1", fontSize: 14, lineHeight: 1.8 }}>{result.rekomendasi_rate}</div></RC>}
              {result.quick_wins?.length > 0 && (
                <RC emoji="⚡" title="Quick wins — lakuin ini duluan!" acc={C.lime}>
                  {result.quick_wins.map((q,i) => (
                    <div key={i} style={{ display: "flex", gap: 11, marginBottom: 9, alignItems: "flex-start" }}>
                      <div style={{ minWidth: 24, height: 24, borderRadius: 7, background: `${C.lime}18`, border: `1px solid ${C.lime}40`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: C.lime, fontWeight: 900, flexShrink: 0 }}>{i+1}</div>
                      <span style={{ color: "#cbd5e1", fontSize: 14, lineHeight: 1.7, paddingTop: 2 }}>{q}</span>
                    </div>
                  ))}
                </RC>
              )}
              {result.proyeksi && <RC emoji="🏁" title="Proyeksi kalau semua dijalankan" acc={C.lime}><p style={{ color: "#64748b", fontSize: 14, lineHeight: 1.8, margin: 0 }}>{result.proyeksi}</p></RC>}
            </>}

            {/* ── PROPOSAL RESULTS ── */}
            {tab === "proposal" && <>
              <ScoreCard score={result.skor_proposal} label="Skor Proposal" summary={result.hook_analisis} extra={result.kemungkinan_menang ? `Estimasi menang: ${result.kemungkinan_menang}` : null} verdict={result.verdict} />
              {result.kelebihan?.length > 0 && <RC emoji="✅" title="Kelebihan proposal lo" acc={C.lime}>{result.kelebihan.map((k,i) => <BR key={i} text={k} color={C.lime} icon="↗" />)}</RC>}
              {result.kekurangan?.length > 0 && <RC emoji="⚠️" title="Yang kurang nih" acc="#fbbf24">{result.kekurangan.map((k,i) => <BR key={i} text={k} color="#fbbf24" icon="!" />)}</RC>}
              {result.proposal_rewrite && (
                <RC emoji="🤌" title="Versi proposal lebih menarik — siap copas!" acc={C.purple}>
                  <div style={{ background: "#0c0c10", borderRadius: 11, padding: 16, color: "#cbd5e1", fontSize: 13, lineHeight: 2, whiteSpace: "pre-wrap", borderLeft: `3px solid ${C.purple}` }}>{result.proposal_rewrite}</div>
                  {result.tips_followup && <div style={{ marginTop: 11, padding: 12, background: `${C.purple}12`, borderRadius: 9, fontSize: 13, color: "#64748b" }}>💡 <strong style={{ color: C.purple }}>After send:</strong> {result.tips_followup}</div>}
                </RC>
              )}
              {result.red_flags_job?.length > 0 && <RC emoji="🚫" title="Red flag dari job post ini" acc={C.pink}>{result.red_flags_job.map((r,i) => <BR key={i} text={r} color={C.pink} icon="✗" />)}</RC>}
            </>}

            {/* ── JOB DETAIL RESULTS ── */}
            {tab === "jobdetail" && <>
              {/* Peluang menang */}
              {result.skor_peluang !== undefined && (
                <div className="fu" style={{ background: C.card, border: `1.5px solid ${result.skor_peluang >= 70 ? C.lime : "#fbbf24"}55`, borderRadius: 18, padding: "24px 20px", display: "flex", alignItems: "center", gap: 20, boxShadow: `0 0 28px ${C.pink}15` }}>
                  <div style={{ textAlign: "center", minWidth: 90 }}>
                    <div style={{ fontFamily: "'Space Mono',monospace", fontSize: 56, fontWeight: 700, color: result.skor_peluang >= 70 ? C.lime : "#fbbf24", lineHeight: 1 }}>{result.skor_peluang}</div>
                    <div style={{ fontSize: 10, color: "#334155", letterSpacing: 2, marginTop: 3 }}>/ 100</div>
                    <span className="pill" style={{ background: `${C.pink}20`, color: C.pink, border: `1px solid ${C.pink}40`, marginTop: 8, fontSize: 11 }}>peluang menang</span>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 17, fontWeight: 900, color: "#fff", marginBottom: 8 }}>Bedah Job Post Selesai 🎯</div>
                    <p style={{ color: "#64748b", fontSize: 13, lineHeight: 1.8, margin: 0 }}>{result.insight_kompetitor}</p>
                  </div>
                </div>
              )}

              {/* Psikologi klien */}
              {result.psikologi_klien && (
                <RC emoji="🧠" title="Psikologi klien ini — baca dulu sebelum nulis apapun" acc={C.purple}>
                  {[
                    { label: "😰 Pain Point Utama",      val: result.psikologi_klien.pain_point_utama,    color: C.pink },
                    { label: "😨 Yang Ditakuti Klien",   val: result.psikologi_klien.ketakutan_klien,     color: "#fbbf24" },
                    { label: "🤫 Keinginan Tersembunyi", val: result.psikologi_klien.keinginan_tersembunyi, color: C.purple },
                    { label: "🧩 Tipe Klien",            val: result.psikologi_klien.tipe_klien,          color: C.blue },
                  ].map(({ label, val, color }) => (
                    <div key={label} style={{ background: "#0c0c10", borderRadius: 11, padding: 13, marginBottom: 9, borderLeft: `3px solid ${color}` }}>
                      <div style={{ fontSize: 11, color, fontWeight: 700, marginBottom: 4, letterSpacing: 0.4 }}>{label}</div>
                      <div style={{ fontSize: 14, color: "#cbd5e1", lineHeight: 1.75 }}>{val}</div>
                    </div>
                  ))}
                </RC>
              )}

              {/* 3 Hook pembuka */}
              {result.hook_pembuka?.length > 0 && (
                <RC emoji="🪝" title="3 Versi Hook Pembuka — pilih yang paling cocok" acc={C.lime}>
                  {result.hook_pembuka.map((h,i) => (
                    <div key={i} style={{ background: "#0c0c10", borderRadius: 11, padding: 14, marginBottom: 9, border: `1px solid ${C.lime}20` }}>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, marginBottom: 8 }}>
                        <div style={{ minWidth: 22, height: 22, borderRadius: 6, background: `${C.lime}20`, border: `1px solid ${C.lime}44`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: C.lime, fontWeight: 900, flexShrink: 0 }}>{i+1}</div>
                        <div style={{ fontSize: 14, color: "#fff", fontWeight: 700, fontStyle: "italic", lineHeight: 1.6 }}>"{h.hook}"</div>
                      </div>
                      <div style={{ fontSize: 12, color: "#475569", lineHeight: 1.6, paddingLeft: 31 }}>→ {h.alasan}</div>
                    </div>
                  ))}
                </RC>
              )}

              {/* Poin wajib */}
              {result.poin_wajib_proposal?.length > 0 && (
                <RC emoji="📌" title="Poin WAJIB ada di proposal lo" acc={C.blue}>
                  {result.poin_wajib_proposal.map((p,i) => (
                    <div key={i} style={{ background: "#0c0c10", borderRadius: 11, padding: 13, marginBottom: 9, borderLeft: `3px solid ${C.blue}` }}>
                      <div style={{ fontWeight: 800, color: "#fff", fontSize: 13, marginBottom: 5 }}>✦ {p.poin}</div>
                      <div style={{ fontSize: 13, color: C.lime, fontStyle: "italic", marginBottom: 5 }}>"{p.contoh_kalimat}"</div>
                      <div style={{ fontSize: 12, color: "#475569" }}>{p.alasan}</div>
                    </div>
                  ))}
                </RC>
              )}

              {/* Kata ajaib */}
              {result.kata_ajaib?.length > 0 && (
                <RC emoji="✨" title="Kata & frasa ajaib yang resonan sama klien ini" acc={C.pink}>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {result.kata_ajaib.map((k,i) => (
                      <span key={i} className="pill" style={{ background: `${C.pink}18`, color: C.pink, border: `1px solid ${C.pink}44`, fontSize: 13 }}>"{k}"</span>
                    ))}
                  </div>
                </RC>
              )}

              {/* Pertanyaan cerdas */}
              {result.pertanyaan_cerdas?.length > 0 && (
                <RC emoji="❓" title="Pertanyaan cerdas yang bikin klien terkesan" acc={C.purple}>
                  {result.pertanyaan_cerdas.map((q,i) => (
                    <div key={i} style={{ background: "#0c0c10", borderRadius: 11, padding: 13, marginBottom: 9, borderLeft: `3px solid ${C.purple}` }}>
                      <div style={{ fontWeight: 700, color: "#fff", fontSize: 14, marginBottom: 5, fontStyle: "italic" }}>"{q.pertanyaan}"</div>
                      <div style={{ fontSize: 12, color: "#475569" }}>💡 Efek: {q.efek}</div>
                    </div>
                  ))}
                </RC>
              )}

              {/* Jangan ditulis */}
              {result.hal_yang_jangan_ditulis?.length > 0 && (
                <RC emoji="🚫" title="JANGAN tulis ini — instant reject!" acc={C.pink}>
                  {result.hal_yang_jangan_ditulis.map((h,i) => <BR key={i} text={h} color={C.pink} icon="✗" />)}
                </RC>
              )}

              {/* Negosiasi rate */}
              {result.negosiasi_rate && (
                <RC emoji="💰" title="Strategi rate biar gak ditolak" acc={C.orange}>
                  <div style={{ background: "#0c0c10", borderRadius: 11, padding: 13, color: "#cbd5e1", fontSize: 14, lineHeight: 1.8 }}>{result.negosiasi_rate}</div>
                </RC>
              )}

              {/* Proposal siap kirim */}
              {result.proposal_siap_kirim && (
                <RC emoji="🚀" title="Proposal lengkap siap kirim — copas & sesuaikan!" acc={C.lime}>
                  <div style={{ background: "#0c0c10", borderRadius: 13, padding: 18, color: "#e2e8f0", fontSize: 14, lineHeight: 2.1, whiteSpace: "pre-wrap", borderLeft: `3px solid ${C.lime}` }}>{result.proposal_siap_kirim}</div>
                  <div style={{ marginTop: 11, padding: 12, background: `${C.lime}0c`, borderRadius: 9, fontSize: 12, color: "#475569", textAlign: "center" }}>💡 Sesuaikan nama klien & detail spesifik lo sebelum kirim</div>
                </RC>
              )}
            </>}

            {/* ── STRATEGI RESULTS ── */}
            {tab === "strategi" && <>
              {result.diagnosis && <RC emoji="🔍" title="Diagnosa situasi lo sekarang" acc={C.blue}><p style={{ color: "#64748b", fontSize: 14, lineHeight: 1.8, margin: 0 }}>{result.diagnosis}</p></RC>}
              {result.strategi_30_hari && (
                <div>
                  <div style={{ fontSize: 11, color: "#334155", letterSpacing: 2, marginBottom: 11, fontWeight: 700 }}>📅 ROADMAP 90 HARI LO</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
                    {[
                      { data: result.strategi_30_hari, label: "30 Hari", color: C.lime,     emoji: "🌱" },
                      { data: result.strategi_60_hari, label: "60 Hari", color: "#fbbf24",  emoji: "📈" },
                      { data: result.strategi_90_hari, label: "90 Hari", color: C.blue,     emoji: "🏆" },
                    ].map(({ data, label, color, emoji }) => (
                      <div key={label} className="fu" style={{ background: C.card, border: `1.5px solid ${color}30`, borderRadius: 14, padding: 15 }}>
                        <div style={{ fontSize: 18, marginBottom: 4 }}>{emoji}</div>
                        <div style={{ fontFamily: "'Space Mono',monospace", fontSize: 11, color, fontWeight: 700, marginBottom: 5 }}>{label}</div>
                        <div style={{ fontSize: 12, color: "#475569", marginBottom: 10, lineHeight: 1.6 }}>{data?.fokus}</div>
                        {data?.aksi?.map((a,i) => (
                          <div key={i} style={{ display: "flex", gap: 7, marginBottom: 7, alignItems: "flex-start" }}>
                            <span style={{ color, fontSize: 11, fontWeight: 700, minWidth: 14 }}>{i+1}.</span>
                            <span style={{ color: "#64748b", fontSize: 12, lineHeight: 1.6 }}>{a}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {result.kata_kunci_profile?.length > 0 && (
                <RC emoji="🔑" title="Keyword yang harus ada di profil lo" acc={C.purple}>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {result.kata_kunci_profile.map((k,i) => (
                      <span key={i} className="pill" style={{ background: `${C.purple}18`, color: C.purple, border: `1px solid ${C.purple}44`, fontSize: 13 }}>#{k}</span>
                    ))}
                  </div>
                </RC>
              )}
              {result.red_flags_hindari?.length > 0 && <RC emoji="🚫" title="Jangan lakuin ini!" acc={C.pink}>{result.red_flags_hindari.map((r,i) => <BR key={i} text={r} color={C.pink} icon="✗" />)}</RC>}
              {(result.benchmark_sukses || result.diferensiasi) && (
                <RC emoji="🏁" title="Target & cara lo beda dari kompetitor" acc={C.lime}>
                  {result.benchmark_sukses && <div className="pill" style={{ background: `${C.lime}18`, color: C.lime, border: `1px solid ${C.lime}44`, marginBottom: 10 }}>🎯 {result.benchmark_sukses}</div>}
                  {result.diferensiasi && <p style={{ color: C.blue, fontSize: 13, margin: 0, lineHeight: 1.7 }}>💡 {result.diferensiasi}</p>}
                </RC>
              )}
            </>}

            {/* Bottom */}
            <div style={{ background: `linear-gradient(135deg,${C.lime}0e,${C.blue}09)`, border: `1px solid ${C.lime}25`, borderRadius: 18, padding: "20px", textAlign: "center", marginTop: 4 }}>
              <div style={{ fontSize: 24, marginBottom: 7 }}>🎉</div>
              <div style={{ fontWeight: 800, fontSize: 15, color: "#fff", marginBottom: 5 }}>Analisis selesai!</div>
              <div style={{ color: "#334155", fontSize: 13 }}>Jalanin satu-satu. Konsisten = cuan 💸</div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}

// ─── SUBCOMPONENTS ────────────────────────────────────────────────────────────

function ScoreCard({ score, label, summary, extra, verdict }) {
  const color = score >= 75 ? "#c8ff00" : score >= 50 ? "#fbbf24" : "#ff3cac";
  return (
    <div className="fu" style={{ background: C.card, border: `1.5px solid ${color}50`, borderRadius: 18, padding: "24px 20px", display: "flex", alignItems: "center", gap: 20, boxShadow: `0 0 28px ${color}15` }}>
      <div style={{ textAlign: "center", minWidth: 90 }}>
        <div style={{ fontFamily: "'Space Mono',monospace", fontSize: 56, fontWeight: 700, color, lineHeight: 1 }}>{score ?? "—"}</div>
        <div style={{ fontSize: 10, color: "#334155", letterSpacing: 2, marginTop: 3 }}>/ 100</div>
        <span className="pill" style={{ background: `${color}20`, color, border: `1px solid ${color}44`, marginTop: 8, fontSize: 11 }}>
          {score >= 75 ? "🔥 Mantap!" : score >= 50 ? "⚠️ Lumayan" : "💀 Perlu benah"}
        </span>
      </div>
      <div style={{ flex: 1 }}>
        {verdict && <div style={{ fontSize: 18, fontWeight: 900, color: "#fff", marginBottom: 8 }}>{verdict}</div>}
        {summary && <p style={{ color: "#64748b", fontSize: 14, lineHeight: 1.8, margin: "0 0 8px" }}>{summary}</p>}
        {extra && <span className="pill" style={{ background: `${C.lime}18`, color: C.lime, border: `1px solid ${C.lime}44` }}>{extra}</span>}
      </div>
    </div>
  );
}

function SL({ emoji, text }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 16 }}>
      <span style={{ fontSize: 18 }}>{emoji}</span>
      <span style={{ fontWeight: 800, fontSize: 15, color: "#e2e8f0" }}>{text}</span>
    </div>
  );
}

function F({ label, ph, val, set, multi, rows }) {
  const base = { width: "100%", background: "#0c0c10", border: `1.5px solid ${C.border}`, borderRadius: 11, padding: "10px 14px", color: "#e2e8f0", fontFamily: "'DM Sans','Segoe UI',sans-serif", fontSize: 14, boxSizing: "border-box" };
  return (
    <div>
      <div style={{ fontSize: 12, color: "#334155", marginBottom: 5, fontWeight: 600 }}>{label}</div>
      {multi
        ? <textarea value={val} onChange={e => set(e.target.value)} placeholder={ph} rows={rows} style={{ ...base, resize: "vertical", lineHeight: 1.6 }} />
        : <input value={val} onChange={e => set(e.target.value)} placeholder={ph} style={base} />}
    </div>
  );
}

function InfoBox({ color, text }) {
  return (
    <div style={{ marginTop: 12, padding: 13, background: `${color}0c`, borderRadius: 11, border: `1px solid ${color}28`, fontSize: 13, color: "#475569", lineHeight: 1.7 }}>
      💡 {text}
    </div>
  );
}

function RC({ emoji, title, acc, children }) {
  return (
    <div className="fu" style={{ background: C.card, border: `1.5px solid ${acc}30`, borderRadius: 18, padding: "20px 18px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
        <span style={{ fontSize: 16 }}>{emoji}</span>
        <span style={{ fontWeight: 800, fontSize: 14, color: "#e2e8f0" }}>{title}</span>
      </div>
      {children}
    </div>
  );
}

function BR({ text, color, icon }) {
  return (
    <div style={{ display: "flex", gap: 10, marginBottom: 9, alignItems: "flex-start" }}>
      <span style={{ color, fontWeight: 800, fontSize: 14, minWidth: 16, flexShrink: 0 }}>{icon}</span>
      <span style={{ color: "#64748b", fontSize: 14, lineHeight: 1.7 }}>{text}</span>
    </div>
  );
}
