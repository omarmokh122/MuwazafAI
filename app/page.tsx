'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  ClipboardCheck,
  FileSearch,
  Languages,
  ListTodo,
  Mic,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  UserRound,
  Workflow,
} from 'lucide-react'
import { Logo } from '@/components/ui/logo'
import { PlanGrid } from '@/components/billing/plan-grid'
import {
  HiringDashboardScreen,
  JobBoardScreen,
  LiveInterviewScreen,
  ScoreCard,
  WorkflowScreen,
} from '@/components/landing/product-screens'

type Track = 'candidate' | 'company'

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const },
}

const FLOWS: Record<Track, Array<{ title: string; body: string; Icon: typeof Briefcase }>> = {
  company: [
    { title: 'Create your company account', body: 'Sign up as a company. We verify you within one business day.', Icon: Building2 },
    { title: 'Post a job', body: 'Write the role once. It goes live on the Muwaazaf job board for every candidate.', Icon: Send },
    { title: 'Nadia interviews applicants', body: 'Every applicant gets a live video interview grounded in your job description.', Icon: Mic },
    { title: 'Review ranked reports', body: 'Scores, strengths, gaps and the full transcript. Shortlist in one click.', Icon: ClipboardCheck },
  ],
  candidate: [
    { title: 'Create your free account', body: 'Sign up as a candidate and add your CV and target role.', Icon: UserRound },
    { title: 'Find and apply', body: 'Browse verified companies on the job board and apply in one click.', Icon: Briefcase },
    { title: 'Interview with Nadia', body: 'Practise anytime, or take the real screening interview for a job you applied to.', Icon: Mic },
    { title: 'Improve and get hired', body: 'Get scored feedback, close your skill gaps and track every application.', Icon: BarChart3 },
  ],
}

const CANDIDATE_TOOLS = [
  { title: 'CV matcher', body: 'ATS score and keyword gaps against any job description.', Icon: FileSearch },
  { title: 'Application tracker', body: 'A clean pipeline from applied to offer, with reminders.', Icon: ListTodo },
  { title: 'Salary benchmarks', body: 'Pay ranges by role and city to negotiate with data.', Icon: BarChart3 },
  { title: 'Labour-rights assistant', body: 'Answers grounded in Lebanese labour law.', Icon: Scale },
  { title: 'Cover letters & prep', body: 'Role-specific letters and interview question banks.', Icon: Sparkles },
  { title: 'Arabic and English', body: 'The whole workspace, Nadia included, in both languages.', Icon: Languages },
]

const FAQ = [
  {
    q: 'Do I need a credit card for the free trial?',
    a: 'No. Every new account starts a 14-day trial with no card. Candidates keep a free plan afterwards; companies choose a plan to keep publishing jobs.',
  },
  {
    q: 'How does Nadia interview candidates?',
    a: 'Nadia runs a spoken video interview in the browser. She asks one question at a time, follows up on shallow answers and grounds every question in the job description. At the end she writes a scored report.',
  },
  {
    q: 'Can we use our own interview process?',
    a: 'Yes. On the Growth plan your company gets its own interviewer: persona, questions and a hiring playbook you edit yourself. Enterprise workflows can call your HR systems through API nodes.',
  },
  {
    q: 'Who can see interview reports?',
    a: 'The candidate sees their own reports. A company sees reports only for candidates who applied to its jobs. Reports are generated on the server and cannot be edited by the browser.',
  },
]

function SectionHeading({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <motion.div {...reveal} className="mx-auto mb-14 max-w-2xl text-center">
      <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-el-warm-gray">{eyebrow}</p>
      <h2 className="mt-3 text-4xl font-light tracking-tight text-el-black md:text-[52px] md:leading-[1.05]">{title}</h2>
      {body ? <p className="mt-5 text-[17px] leading-[1.6] text-el-dark-gray">{body}</p> : null}
    </motion.div>
  )
}

function TrackToggle({ track, onChange }: { track: Track; onChange: (track: Track) => void }) {
  return (
    <div className="mx-auto mb-12 flex w-fit rounded-full bg-el-light-gray p-1 ring-1 ring-black/[0.04]" role="tablist">
      {(
        [
          { key: 'company', label: 'For companies', Icon: Building2 },
          { key: 'candidate', label: 'For job seekers', Icon: Briefcase },
        ] as const
      ).map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={track === key}
          onClick={() => onChange(key)}
          className={`flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-medium transition-colors sm:px-5 sm:text-[14px] ${
            track === key ? 'bg-el-black text-white shadow-el-card' : 'text-el-dark-gray hover:text-el-black'
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  )
}

export default function LandingPage() {
  const [flowTrack, setFlowTrack] = useState<Track>('company')
  const [priceTrack, setPriceTrack] = useState<Track>('company')

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-el-white font-sans text-el-black selection:bg-el-light-gray">
      <header className="fixed top-0 z-50 w-full border-b bg-el-white/85 shadow-el-edge backdrop-blur-xl">
        <div className="container mx-auto flex h-16 max-w-[1200px] items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center">
              <Logo />
            </span>
            <span className="text-[17px] font-medium tracking-tight">Muwaazaf</span>
          </Link>
          <nav className="hidden items-center gap-7 text-[14px] text-el-dark-gray md:flex" aria-label="Sections">
            <a href="#how" className="hover:text-el-black">How it works</a>
            <a href="#companies" className="hover:text-el-black">For companies</a>
            <a href="#candidates" className="hover:text-el-black">For job seekers</a>
            <a href="#pricing" className="hover:text-el-black">Pricing</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden text-[14px] font-medium text-el-dark-gray hover:text-el-black sm:inline-flex">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-full bg-el-black px-5 py-2 text-[13px] font-semibold text-white shadow-el-card hover:bg-el-dark-gray"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="relative flex-1 pt-16">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            className="absolute inset-0 -z-10 opacity-60"
            style={{
              backgroundImage: 'radial-gradient(rgba(0,0,0,0.09) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
              maskImage: 'radial-gradient(ellipse at 30% 40%, black 30%, transparent 75%)',
            }}
          />
          <div className="container mx-auto grid max-w-[1200px] items-center gap-14 px-6 pb-24 pt-16 lg:grid-cols-[1.1fr_0.9fr] lg:pb-32 lg:pt-24">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
              <span className="inline-flex items-center gap-2 rounded-full bg-el-near-white px-3 py-1 text-[12.5px] font-medium text-el-dark-gray ring-1 ring-black/[0.06]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Meet Nadia, the AI interviewer
              </span>
              <h1 className="mt-6 text-5xl font-light leading-[1.03] tracking-[-0.02em] md:text-[68px]">
                Hiring and job hunting,
                <br />
                <span className="text-el-warm-gray">one interview away.</span>
              </h1>
              <p className="mt-7 max-w-xl text-[18px] leading-[1.6] text-el-dark-gray">
                Companies post jobs and Nadia interviews every applicant by video, with a scored report
                for each. Job seekers apply in one click, practise with Nadia, and walk into the real
                interview prepared.
              </p>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/signup?type=company"
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-el-black px-6 text-[15px] font-semibold text-white shadow-el-card hover:bg-el-dark-gray"
                >
                  <Building2 className="h-4 w-4" aria-hidden="true" /> I&apos;m hiring
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-el-black shadow-el-outline-ring hover:bg-el-near-white"
                >
                  <Briefcase className="h-4 w-4" aria-hidden="true" /> I&apos;m looking for a job
                </Link>
              </div>
              <p className="mt-5 text-[13px] text-el-warm-gray">14-day free trial · No credit card · Arabic and English</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="relative mx-auto w-full max-w-[440px]"
            >
              <LiveInterviewScreen />
              <div className="absolute -end-4 top-[34%] hidden sm:block lg:-end-24">
                <ScoreCard />
              </div>
            </motion.div>
          </div>
        </section>

        {/* Marketplace loop */}
        <section id="how" className="border-t bg-el-light-gray py-28 shadow-el-inset-edge">
          <div className="container mx-auto max-w-[1200px] px-6">
            <SectionHeading
              eyebrow="How it works"
              title="One platform, two sides of the table."
              body="Companies and job seekers meet on the same job board. Nadia sits in the middle and runs a fair, consistent interview for every application."
            />
            <TrackToggle track={flowTrack} onChange={setFlowTrack} />
            <div className="relative grid gap-4 md:grid-cols-4">
              <div className="absolute inset-x-[12%] top-[38px] hidden h-px bg-gradient-to-r from-transparent via-black/15 to-transparent md:block" />
              {FLOWS[flowTrack].map(({ title, body, Icon }, index) => (
                <motion.div
                  key={`${flowTrack}-${title}`}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: index * 0.08 }}
                  className="relative rounded-[20px] bg-white p-6 shadow-el-card-full"
                >
                  <div className="flex items-center gap-3">
                    <span className="relative z-10 flex h-11 w-11 items-center justify-center rounded-xl bg-el-black text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[12px] text-el-warm-gray">0{index + 1}</span>
                  </div>
                  <h3 className="mt-5 text-[17px] font-semibold">{title}</h3>
                  <p className="mt-2 text-[14px] leading-[1.6] text-el-dark-gray">{body}</p>
                </motion.div>
              ))}
            </div>
            <motion.div {...reveal} className="mt-10 flex justify-center">
              <Link
                href={flowTrack === 'company' ? '/signup?type=company' : '/signup'}
                className="inline-flex items-center gap-2 text-[14px] font-semibold text-el-black underline-offset-4 hover:underline"
              >
                {flowTrack === 'company' ? 'Create a company account' : 'Create a candidate account'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </motion.div>
          </div>
        </section>

        {/* For companies */}
        <section id="companies" className="border-t py-28 shadow-el-inset-edge">
          <div className="container mx-auto max-w-[1200px] px-6">
            <SectionHeading
              eyebrow="For companies"
              title="Your hiring dashboard, with an interviewer built in."
              body="Post jobs, watch applicants arrive already interviewed, and shortlist from ranked, evidence-based reports."
            />
            <div className="grid items-center gap-12 lg:grid-cols-[1.25fr_0.75fr]">
              <motion.div {...reveal}>
                <HiringDashboardScreen />
              </motion.div>
              <motion.ul {...reveal} className="space-y-6">
                {[
                  { title: 'Post once, reach every candidate', body: 'Approved companies publish straight to the Muwaazaf job board.', Icon: Send },
                  { title: 'Every applicant interviewed', body: 'Nadia screens applicants by video, day or night, in Arabic or English.', Icon: Mic },
                  { title: 'Decide with evidence', body: 'Ranked scores, per-skill criteria and full transcripts for each candidate.', Icon: ClipboardCheck },
                ].map(({ title, body, Icon }) => (
                  <li key={title} className="flex gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-el-near-white ring-1 ring-black/[0.06]">
                      <Icon className="h-5 w-5 text-el-black" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-[16px] font-semibold">{title}</h3>
                      <p className="mt-1 text-[14px] leading-[1.6] text-el-dark-gray">{body}</p>
                    </div>
                  </li>
                ))}
              </motion.ul>
            </div>

            <div className="mt-24 grid items-center gap-12 lg:grid-cols-[0.75fr_1.25fr]">
              <motion.div {...reveal} className="order-2 lg:order-1">
                <span className="inline-flex items-center gap-2 rounded-full bg-el-black px-3 py-1 text-[12px] font-semibold text-white">
                  <Workflow className="h-3.5 w-3.5" aria-hidden="true" /> Growth plan
                </span>
                <h3 className="mt-4 text-3xl font-light tracking-tight md:text-[40px] md:leading-[1.1]">
                  Design your own interviewer.
                </h3>
                <p className="mt-4 text-[16px] leading-[1.6] text-el-dark-gray">
                  Start from Nadia&apos;s template and tune the persona, the questions and the hiring
                  playbook in a visual workflow. Test it before it goes live, and every applicant to
                  your jobs meets your interviewer.
                </p>
                <ul className="mt-6 space-y-2 text-[14px] text-el-dark-gray">
                  <li className="flex items-center gap-2"><Bot className="h-4 w-4" aria-hidden="true" /> Persona and tone per company</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" aria-hidden="true" /> API keys stay with the platform, never in the browser</li>
                  <li className="flex items-center gap-2"><Sparkles className="h-4 w-4" aria-hidden="true" /> Test runs before you publish</li>
                </ul>
              </motion.div>
              <motion.div {...reveal} className="order-1 lg:order-2">
                <WorkflowScreen />
              </motion.div>
            </div>
          </div>
        </section>

        {/* For candidates */}
        <section id="candidates" className="border-t bg-el-warm-stone/50 py-28 shadow-el-inset-edge">
          <div className="container mx-auto max-w-[1200px] px-6">
            <SectionHeading
              eyebrow="For job seekers"
              title="Apply, practise, and get hired."
              body="Real jobs from verified companies, an interviewer you can practise with anytime, and the tools to close the gap."
            />
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <motion.div {...reveal}>
                <JobBoardScreen />
              </motion.div>
              <motion.div {...reveal} className="relative">
                <div className="overflow-hidden rounded-[22px] bg-white shadow-el-card-full">
                  <div className="relative h-[220px]">
                    <Image
                      src="/images/avatar/nadia/nadia-neutral.jpg"
                      alt="Nadia ready for a practice interview"
                      fill
                      sizes="(min-width: 1024px) 560px, 90vw"
                      className="object-cover object-[50%_22%]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                    <p className="absolute bottom-4 start-5 text-[15px] font-semibold text-white">Practise with Nadia</p>
                  </div>
                  <div className="p-6">
                    <p className="text-[14px] leading-[1.6] text-el-dark-gray">
                      Spoken interviews for your target role, with a score, strengths and three things
                      to fix after every session. The free plan includes three a month; Pro is unlimited.
                    </p>
                    <Link href="/signup" className="mt-4 inline-flex items-center gap-1 text-[14px] font-semibold text-el-black hover:underline">
                      Start practising free <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            </div>

            <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CANDIDATE_TOOLS.map(({ title, body, Icon }) => (
                <motion.div key={title} {...reveal} className="rounded-[18px] bg-white p-6 shadow-el-card-full">
                  <Icon className="h-5 w-5 text-el-black" aria-hidden="true" />
                  <h3 className="mt-4 text-[16px] font-semibold">{title}</h3>
                  <p className="mt-1.5 text-[14px] leading-[1.6] text-el-dark-gray">{body}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="border-t py-28 shadow-el-inset-edge">
          <div className="container mx-auto max-w-[1100px] px-6">
            <SectionHeading
              eyebrow="Pricing"
              title="Start free. Upgrade when it works for you."
              body="Every account begins with a 14-day trial of the paid plan. No credit card required."
            />
            <TrackToggle track={priceTrack} onChange={setPriceTrack} />
            <PlanGrid audience={priceTrack} mode="marketing" />
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t bg-el-light-gray py-24 shadow-el-inset-edge">
          <div className="container mx-auto max-w-[820px] px-6">
            <SectionHeading eyebrow="Questions" title="Good to know." />
            <div className="space-y-3">
              {FAQ.map((item) => (
                <details key={item.q} className="group rounded-2xl bg-white p-5 shadow-el-card-full">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-medium">
                    {item.q}
                    <span className="text-el-warm-gray transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                  </summary>
                  <p className="mt-3 text-[14.5px] leading-[1.65] text-el-dark-gray">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t bg-el-black py-28 text-white">
          <div className="container mx-auto max-w-[900px] px-6 text-center">
            <motion.h2 {...reveal} className="text-4xl font-light tracking-tight md:text-[60px] md:leading-[1.05]">
              Your next hire, or your next job,
              <br />
              <span className="text-white/55">starts with one interview.</span>
            </motion.h2>
            <div className="mt-12 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/signup?type=company" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-el-black hover:bg-white/90">
                <Building2 className="h-4 w-4" aria-hidden="true" /> Start hiring free
              </Link>
              <Link href="/signup" className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold text-white ring-1 ring-white/30 hover:bg-white/10">
                <Briefcase className="h-4 w-4" aria-hidden="true" /> Find a job
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t bg-el-white pb-12 pt-20 shadow-el-inset-edge">
        <div className="container mx-auto max-w-[1200px] px-6">
          <div className="mb-14 flex flex-col items-center justify-between gap-8 md:flex-row">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center">
                <Logo />
              </span>
              <span className="text-[20px] font-light tracking-tight">Muwaazaf</span>
            </div>
            <div className="text-center md:text-right">
              <p className="mb-1 font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-el-warm-gray">Engineered by</p>
              <p className="text-[15px] font-medium text-el-dark-gray">Omar Mokhtar &amp; Hanan Aref</p>
              <p className="mt-1 text-[13px] text-el-warm-gray">AI Engineers</p>
            </div>
          </div>
          <div className="flex flex-col items-center justify-between gap-6 border-t pt-8 shadow-el-inset-edge md:flex-row">
            <p className="text-[13px] text-el-warm-gray">© {new Date().getFullYear()} Muwaazaf AI. All rights reserved.</p>
            <div className="flex gap-6 text-[13px] font-medium text-el-warm-gray">
              <a href="#pricing" className="hover:text-el-black">Pricing</a>
              <Link href="/login" className="hover:text-el-black">Sign in</Link>
              <Link href="#" className="hover:text-el-black">Privacy</Link>
              <Link href="#" className="hover:text-el-black">Terms</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
