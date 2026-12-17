import Image from 'next/image'
import {
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  Circle,
  Clock,
  FileSearch,
  Languages,
  FileText,
  MapPin,
  NotebookPen,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react'

// Product screens for the marketing page, drawn with the same components and tokens
// as the app so they stay sharp at every size. Names and figures are illustrative.

export function BrowserFrame({
  url,
  children,
  className = '',
}: {
  url: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={`overflow-hidden rounded-[18px] bg-white shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)] ring-1 ring-black/[0.08] ${className}`}
    >
      <div className="flex items-center gap-2 border-b border-black/[0.06] bg-el-near-white px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        <span className="ms-3 flex-1 truncate rounded-md bg-white px-3 py-1 text-[11px] text-el-warm-gray ring-1 ring-black/[0.05]">
          {url}
        </span>
      </div>
      {children}
    </div>
  )
}

export function LiveInterviewScreen({
  name = 'Sara',
  subtitle = 'Cedar Labs · Backend Engineer',
}: {
  name?: string
  subtitle?: string
}) {
  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[22px] bg-[#0e0e15] text-white shadow-[0_40px_90px_-30px_rgba(0,0,0,0.6)]">
      <Image
        src="/images/avatar/nadia/nadia-talk-mid.jpg"
        alt="An AI interviewer on a live video interview"
        fill
        sizes="(min-width: 1024px) 460px, 90vw"
        className="object-cover object-top"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 text-[11px] font-medium">
        <span className="flex items-center gap-2 rounded-full bg-black/55 px-2.5 py-1 backdrop-blur">
          <span className="flex items-center gap-1 font-bold tracking-[0.08em] text-red-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" /> LIVE
          </span>
          <span className="tabular-nums text-white/85">06:42</span>
        </span>
        <span className="flex items-end gap-[2px] rounded-full bg-black/55 px-2 py-1.5 backdrop-blur" aria-hidden="true">
          {[5, 7, 9, 11].map((height) => (
            <span key={height} className="w-[3px] rounded-sm bg-emerald-400" style={{ height }} />
          ))}
        </span>
      </div>
      <div className="absolute end-4 top-14 flex h-28 w-20 items-end justify-center overflow-hidden rounded-xl border border-white/20 bg-gradient-to-b from-[#3a3f4a] to-[#1b1e24]">
        <div className="mb-[-12px] h-16 w-14 rounded-t-full bg-white/15" />
        <div className="absolute top-6 h-9 w-9 rounded-full bg-white/20" />
        <span className="absolute bottom-1 start-1.5 text-[9px] text-white/70">You</span>
      </div>
      <div className="absolute inset-x-0 bottom-0 space-y-3 p-4">
        <p className="mx-auto max-w-[92%] rounded-lg bg-black/65 px-3 py-2 text-center text-[13px] leading-snug backdrop-blur">
          You mentioned leading the migration to PostgreSQL. How did you keep writes safe during
          the cut-over?
        </p>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[15px] font-semibold">{name}</p>
            <p className="text-[11.5px] text-white/65">{subtitle}</p>
          </div>
          <span className="rounded-md bg-white/10 px-2 py-1 text-[10.5px] text-white/75">HD</span>
        </div>
      </div>
    </div>
  )
}

export function ScoreCard() {
  const criteria = [
    { label: 'Technical depth', score: 88 },
    { label: 'Problem solving', score: 84 },
    { label: 'Communication', score: 91 },
  ]
  return (
    <div className="w-[260px] rounded-2xl bg-white p-4 text-el-black shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)] ring-1 ring-black/[0.06]">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-el-warm-gray">Interview report</p>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-600/15">
          Strong hire
        </span>
      </div>
      <p className="mt-2 flex items-baseline gap-1">
        <span className="text-[34px] font-semibold tracking-tight">87</span>
        <span className="text-[13px] text-el-warm-gray">/ 100</span>
      </p>
      <div className="mt-3 space-y-2">
        {criteria.map((item) => (
          <div key={item.label}>
            <div className="flex justify-between text-[11.5px] text-el-dark-gray">
              <span>{item.label}</span>
              <span className="font-semibold text-el-black">{item.score}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-el-light-gray">
              <div className="h-full rounded-full bg-el-black" style={{ width: `${item.score}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const PIPELINE = [
  { name: 'Lina H.', role: 'Backend Engineer', score: 87, stage: 'Shortlisted', tone: 'emerald' },
  { name: 'Karim S.', role: 'Backend Engineer', score: 79, stage: 'Interviewed', tone: 'sky' },
  { name: 'Maya R.', role: 'Product Designer', score: 92, stage: 'Offer', tone: 'violet' },
  { name: 'Ziad T.', role: 'Data Analyst', score: 64, stage: 'Applied', tone: 'stone' },
] as const

const TONES: Record<string, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  sky: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  stone: 'bg-el-light-gray text-el-dark-gray ring-black/[0.06]',
}

export function HiringDashboardScreen() {
  return (
    <BrowserFrame url="muwaazaf.app/company">
      <div className="grid grid-cols-[150px_1fr] text-el-black">
        <aside className="border-e border-black/[0.06] bg-white p-3 text-[11.5px]">
          <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-el-warm-gray">Hiring</p>
          {[
            { label: 'Hiring dashboard', Icon: Building2, active: true },
            { label: 'AI interviewer', Icon: Bot },
            { label: 'Job board', Icon: Briefcase },
          ].map(({ label, Icon, active }) => (
            <div
              key={label}
              className={`mb-1 flex items-center gap-2 rounded-md px-2 py-1.5 ${active ? 'bg-el-black text-white' : 'text-el-dark-gray'}`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {label}
            </div>
          ))}
        </aside>
        <div className="space-y-3 bg-el-light-gray p-4">
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Open jobs', value: '4' },
              { label: 'Applicants', value: '38' },
              { label: 'AI interviews', value: '27 / 50' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl bg-white p-3 ring-1 ring-black/[0.04]">
                <p className="text-[10.5px] text-el-warm-gray">{stat.label}</p>
                <p className="mt-1 text-[20px] font-semibold tracking-tight">{stat.value}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl bg-white ring-1 ring-black/[0.04]">
            <div className="flex items-center justify-between border-b border-black/[0.05] px-3 py-2">
              <p className="text-[12px] font-semibold">Applicants · ranked by interview score</p>
              <span className="rounded-md bg-el-black px-2 py-1 text-[10.5px] font-semibold text-white">+ Post a job</span>
            </div>
            {PIPELINE.map((row) => (
              <div key={row.name} className="flex items-center gap-3 border-b border-black/[0.04] px-3 py-2 last:border-0">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-el-light-gray text-[10.5px] font-semibold">
                  {row.name.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium">{row.name}</p>
                  <p className="truncate text-[10.5px] text-el-warm-gray">{row.role}</p>
                </div>
                <span className="text-[12.5px] font-semibold tabular-nums">{row.score}</span>
                <span className={`w-[78px] rounded-full px-2 py-0.5 text-center text-[10px] font-semibold ring-1 ${TONES[row.tone]}`}>
                  {row.stage}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </BrowserFrame>
  )
}

export function JobBoardScreen() {
  const jobs = [
    { title: 'Backend Engineer', company: 'Cedar Labs', place: 'Beirut · Hybrid', tags: ['Python', 'PostgreSQL'] },
    { title: 'Product Designer', company: 'Olive & Co.', place: 'Remote', tags: ['Figma', 'UX research'] },
    { title: 'Data Analyst', company: 'Harbor Analytics', place: 'Beirut · On-site', tags: ['SQL', 'Power BI'] },
  ]
  return (
    <BrowserFrame url="muwaazaf.app/jobs">
      <div className="space-y-2.5 bg-el-light-gray p-4 text-el-black">
        {jobs.map((job) => (
          <div key={job.title} className="flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-black/[0.04]">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-el-near-white ring-1 ring-black/[0.05]">
              <Building2 className="h-4 w-4 text-el-warm-gray" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold">{job.title}</p>
              <p className="flex items-center gap-1 truncate text-[11px] text-el-warm-gray">
                {job.company} · <MapPin className="h-3 w-3" aria-hidden="true" /> {job.place}
              </p>
              <div className="mt-1.5 flex gap-1">
                {job.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-el-near-white px-2 py-0.5 text-[10px] text-el-dark-gray ring-1 ring-black/[0.05]">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <span className="rounded-full bg-el-black px-3 py-1.5 text-[11px] font-semibold text-white">Apply</span>
          </div>
        ))}
      </div>
    </BrowserFrame>
  )
}

export function WorkflowScreen() {
  const nodes = [
    { title: 'Job & CV', Icon: FileText, x: 'left-[4%]', y: 'top-[16%]' },
    { title: 'Playbook', Icon: NotebookPen, x: 'left-[4%]', y: 'top-[60%]' },
    { title: 'Sara · interviewer', Icon: Sparkles, x: 'left-[38%]', y: 'top-[38%]', primary: true },
    { title: 'Scored report', Icon: CheckCircle2, x: 'left-[72%]', y: 'top-[38%]' },
  ]
  return (
    <BrowserFrame url="muwaazaf.app/company/interviewer">
      <div
        className="relative h-[260px] bg-el-light-gray"
        style={{ backgroundImage: 'radial-gradient(rgba(0,0,0,0.08) 1px, transparent 1px)', backgroundSize: '18px 18px' }}
      >
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M26 24 C 32 24, 32 46, 38 46" stroke="#a3a3a3" strokeWidth="0.4" fill="none" vectorEffect="non-scaling-stroke" />
          <path d="M26 68 C 32 68, 32 50, 38 50" stroke="#a3a3a3" strokeWidth="0.4" fill="none" vectorEffect="non-scaling-stroke" />
          <path d="M62 48 L 72 48" stroke="#111" strokeWidth="0.6" fill="none" vectorEffect="non-scaling-stroke" />
        </svg>
        {nodes.map(({ title, Icon, x, y, primary }) => (
          <div
            key={title}
            className={`absolute ${x} ${y} flex w-[24%] items-center gap-2 rounded-xl px-3 py-2.5 text-[11.5px] font-medium shadow-el-card ${
              primary ? 'bg-el-black text-white' : 'bg-white text-el-black'
            }`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${primary ? 'text-emerald-300' : 'text-el-warm-gray'}`} aria-hidden="true" />
            <span className="truncate">{title}</span>
          </div>
        ))}
        <div className="absolute bottom-3 start-3 flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[10.5px] text-el-dark-gray shadow-el-card">
          <Users className="h-3 w-3" aria-hidden="true" /> Used for every applicant to your jobs
        </div>
      </div>
    </BrowserFrame>
  )
}

export function JobPostScreen() {
  return (
    <BrowserFrame url="muwaazaf.app/company · New job">
      <div className="space-y-3 bg-el-light-gray p-4 text-el-black">
        <div className="rounded-xl bg-white p-3 ring-1 ring-black/[0.04]">
          <p className="text-[10.5px] text-el-warm-gray">Job title</p>
          <p className="mt-0.5 text-[13px] font-semibold">Backend Engineer</p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-[11.5px]">
          {[
            ['Location', 'Beirut'],
            ['Work mode', 'Hybrid'],
            ['Salary', '$1.8k–2.4k'],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-white p-2.5 ring-1 ring-black/[0.04]">
              <p className="text-[10px] text-el-warm-gray">{label}</p>
              <p className="mt-0.5 font-medium">{value}</p>
            </div>
          ))}
        </div>
        <div className="rounded-xl bg-white p-3 ring-1 ring-black/[0.04]">
          <p className="text-[10.5px] text-el-warm-gray">Required skills</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {['Python', 'PostgreSQL', 'REST APIs', 'Docker'].map((tag) => (
              <span key={tag} className="rounded-full bg-el-near-white px-2 py-0.5 text-[10.5px] ring-1 ring-black/[0.05]">
                {tag}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-white p-3 ring-1 ring-black/[0.04]">
          <p className="text-[11.5px] text-el-dark-gray">
            Job posts this month <span className="font-semibold text-el-black">3 / 10</span>
          </p>
          <span className="rounded-md bg-el-black px-3 py-1.5 text-[11px] font-semibold text-white">Publish to job board</span>
        </div>
      </div>
    </BrowserFrame>
  )
}

export function InterviewerSettingsScreen() {
  return (
    <BrowserFrame url="muwaazaf.app/company/interviewer">
      <div className="grid grid-cols-[1fr_128px] gap-3 bg-el-light-gray p-4 text-el-black">
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-white p-2.5 ring-1 ring-black/[0.04]">
              <p className="text-[10px] text-el-warm-gray">Interviewer name</p>
              <p className="mt-0.5 text-[12.5px] font-semibold">Sara</p>
            </div>
            <div className="rounded-xl bg-white p-2.5 ring-1 ring-black/[0.04]">
              <p className="text-[10px] text-el-warm-gray">Title</p>
              <p className="mt-0.5 truncate text-[12.5px] font-semibold">Talent partner</p>
            </div>
          </div>
          {[
            { label: 'Voice', Icon: Volume2, options: ['Warm', 'Firm', 'Clear'], active: 'Warm' },
            { label: 'Language', Icon: Languages, options: ['Auto', 'English', 'Arabic'], active: 'Arabic' },
            { label: 'Tone', Icon: Sparkles, options: ['Warm', 'Balanced', 'Rigorous'], active: 'Balanced' },
          ].map(({ label, Icon, options, active }) => (
            <div key={label} className="rounded-xl bg-white p-2.5 ring-1 ring-black/[0.04]">
              <p className="flex items-center gap-1 text-[10px] text-el-warm-gray">
                <Icon className="h-3 w-3" aria-hidden="true" /> {label}
              </p>
              <div className="mt-1.5 flex gap-1">
                {options.map((option) => (
                  <span
                    key={option}
                    className={`rounded-md px-2 py-0.5 text-[10.5px] font-medium ${
                      option === active ? 'bg-el-black text-white' : 'bg-el-near-white text-el-dark-gray'
                    }`}
                  >
                    {option}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="relative overflow-hidden rounded-xl bg-[#0e0e15]">
          <Image src="/images/avatar/nadia/nadia-neutral.jpg" alt="" fill sizes="128px" className="object-cover object-[50%_22%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-2 text-white">
            <p className="text-[12px] font-semibold">Sara</p>
            <p className="text-[9.5px] text-white/70">Cedar Labs</p>
          </div>
        </div>
      </div>
    </BrowserFrame>
  )
}

export function ReportScreen() {
  return (
    <BrowserFrame url="muwaazaf.app/company/reports">
      <div className="grid gap-3 bg-el-light-gray p-4 text-el-black sm:grid-cols-[auto_1fr]">
        <ScoreCard />
        <div className="space-y-2.5">
          <div className="rounded-xl bg-white p-3 ring-1 ring-black/[0.04]">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-emerald-700">Strengths</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-el-dark-gray">
              Clear ownership of the PostgreSQL migration; quantified results (40% faster writes).
            </p>
          </div>
          <div className="rounded-xl bg-white p-3 ring-1 ring-black/[0.04]">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-amber-700">To probe</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-el-dark-gray">
              Limited on-call experience; ask about incident response in the next round.
            </p>
          </div>
          <div className="rounded-xl bg-white p-3 ring-1 ring-black/[0.04]">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-el-warm-gray">Transcript</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-el-dark-gray">
              <span className="font-semibold text-el-black">Sara:</span> How did you keep writes safe during the cut-over?
            </p>
          </div>
        </div>
      </div>
    </BrowserFrame>
  )
}

export function TrackerScreen() {
  const columns = [
    { stage: 'Applied', items: ['Data Analyst · Harbor'] },
    { stage: 'Interviewed', items: ['Backend Eng. · Cedar', 'QA Lead · Olive'] },
    { stage: 'Offer', items: ['Product Designer · Olive'] },
  ]
  return (
    <BrowserFrame url="muwaazaf.app/tracker">
      <div className="grid grid-cols-3 gap-2 bg-el-light-gray p-4 text-el-black">
        {columns.map((column) => (
          <div key={column.stage} className="rounded-xl bg-white p-2.5 ring-1 ring-black/[0.04]">
            <p className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-el-warm-gray">
              <Circle className="h-2.5 w-2.5" aria-hidden="true" /> {column.stage}
            </p>
            <div className="mt-2 space-y-1.5">
              {column.items.map((item) => (
                <div key={item} className="rounded-lg bg-el-near-white p-2 text-[11px] font-medium ring-1 ring-black/[0.04]">
                  {item}
                  <p className="mt-0.5 flex items-center gap-1 text-[9.5px] font-normal text-el-warm-gray">
                    <Clock className="h-2.5 w-2.5" aria-hidden="true" /> 2 days ago
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </BrowserFrame>
  )
}

export function CvMatchScreen() {
  return (
    <BrowserFrame url="muwaazaf.app/scout">
      <div className="space-y-3 bg-el-light-gray p-4 text-el-black">
        <div className="flex items-center gap-4 rounded-xl bg-white p-3 ring-1 ring-black/[0.04]">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full" style={{ background: 'conic-gradient(#111 0 78%, #e5e5e5 78% 100%)' }}>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[15px] font-semibold">78</span>
          </div>
          <div>
            <p className="flex items-center gap-1 text-[12.5px] font-semibold">
              <FileSearch className="h-3.5 w-3.5" aria-hidden="true" /> ATS match for Backend Engineer
            </p>
            <p className="mt-0.5 text-[11px] text-el-warm-gray">Add 3 keywords to pass most screening filters.</p>
          </div>
        </div>
        <div className="rounded-xl bg-white p-3 ring-1 ring-black/[0.04]">
          <p className="text-[10.5px] text-el-warm-gray">Missing keywords</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {['Docker', 'CI/CD', 'Redis'].map((tag) => (
              <span key={tag} className="rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] text-amber-800 ring-1 ring-amber-600/15">
                {tag}
              </span>
            ))}
            {['Python', 'PostgreSQL', 'REST APIs'].map((tag) => (
              <span key={tag} className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] text-emerald-800 ring-1 ring-emerald-600/15">
                {tag} ✓
              </span>
            ))}
          </div>
        </div>
      </div>
    </BrowserFrame>
  )
}
