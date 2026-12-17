'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  Check,
  ClipboardCheck,
  EyeOff,
  FileSearch,
  Languages,
  ListTodo,
  Lock,
  MessagesSquare,
  Mic,
  Minus,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
} from 'lucide-react'
import { Logo } from '@/components/ui/logo'
import { PlanGrid } from '@/components/billing/plan-grid'
import { FeatureShowcase, ScreenCarousel, type ShowcaseItem } from '@/components/landing/feature-showcase'
import {
  CvMatchScreen,
  HiringDashboardScreen,
  InterviewerSettingsScreen,
  JobBoardScreen,
  JobPostScreen,
  LiveInterviewScreen,
  ReportScreen,
  TrackerScreen,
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
    { title: 'Create a company account', body: 'Choose “Hire talent” at sign-up. We verify your company within one business day.', Icon: Building2 },
    { title: 'Post your jobs', body: 'Each job goes live on the Muwaazaf job board, in front of every job seeker.', Icon: Send },
    { title: 'Applicants are interviewed', body: 'Your AI interviewer runs a spoken video interview with each applicant, grounded in the job.', Icon: Mic },
    { title: 'Shortlist with evidence', body: 'Ranked scores, strengths, gaps and full transcripts. Move people through your pipeline.', Icon: ClipboardCheck },
  ],
  candidate: [
    { title: 'Create a free account', body: 'Choose “Find a job” at sign-up and add your CV and target role.', Icon: UserRound },
    { title: 'Find and apply', body: 'Browse verified companies on the job board and apply in one click.', Icon: Briefcase },
    { title: 'Take the interview', body: 'Interview by video when it suits you, and practise beforehand as often as your plan allows.', Icon: Mic },
    { title: 'Track and improve', body: 'Follow every application and use your feedback to close skill gaps.', Icon: BarChart3 },
  ],
}

const COMPANY_FEATURES: ShowcaseItem[] = [
  {
    key: 'post',
    label: 'Post jobs to the board',
    title: 'Job posting',
    body: 'Write the role once: title, skills, location, work mode and salary range. Publishing puts it on the job board that every candidate on Muwaazaf browses.',
    bullets: ['Up to 10 job posts a month on Starter, 50 on Growth', 'Drafts stay private until you publish', 'Close and reopen jobs without using a new post'],
    Icon: Send,
    screen: <JobPostScreen />,
  },
  {
    key: 'interviewer',
    label: 'Brand your interviewer',
    title: 'Interviewer settings',
    body: 'Your applicants meet your interviewer, not ours. Give it a name and title, choose its voice, the interview language, tone and length, and list the focus areas every interview must cover.',
    bullets: ['Name, title, voice and opening line', 'Arabic, English, or the candidate’s language', 'Growth: edit the persona, questions and playbook'],
    Icon: Bot,
    screen: <InterviewerSettingsScreen />,
  },
  {
    key: 'pipeline',
    label: 'Review ranked applicants',
    title: 'Hiring dashboard',
    body: 'Applicants arrive already interviewed and ranked by score. Move each person through applied, shortlisted, interview, offer or rejected, all in one place.',
    bullets: ['Interview score next to every applicant', 'Pipeline stages per job', 'Monthly usage always visible in Billing'],
    Icon: Users,
    screen: <HiringDashboardScreen />,
  },
  {
    key: 'report',
    label: 'Decide with evidence',
    title: 'Interview reports',
    body: 'Every interview ends with a written report: an overall score, per-skill criteria, strengths, gaps to probe and the full transcript, so decisions rest on what was actually said.',
    bullets: ['The same structured questions for every applicant', 'Scores per criterion, not just a gut feeling', 'Reports are visible only to the hiring company'],
    Icon: ClipboardCheck,
    screen: <ReportScreen />,
  },
]

const CANDIDATE_FEATURES: ShowcaseItem[] = [
  {
    key: 'board',
    label: 'Find verified jobs',
    title: 'Job board',
    body: 'Every listing comes from a company the Muwaazaf team has verified. Filter by role, location and work mode, and apply in one click with your profile.',
    bullets: ['Only approved companies can post', 'Salary ranges and skills on each listing', 'One-click applications with an optional cover letter'],
    Icon: Briefcase,
    screen: <JobBoardScreen />,
  },
  {
    key: 'interview',
    label: 'Interview on your schedule',
    title: 'Video interviews',
    body: 'When a company asks you to interview, you do it by video in your browser, whenever suits you. Before that, practise against any job description and get a scored report.',
    bullets: ['Spoken questions, one at a time, with live captions', 'Arabic or English', 'Free plan: 3 practice interviews a month; Pro: unlimited'],
    Icon: Mic,
    screen: <LiveInterviewScreen />,
  },
  {
    key: 'cv',
    label: 'Match your CV to the job',
    title: 'CV matcher',
    body: 'See how your CV scores against a job’s screening filters, which keywords are missing, and what to change before you apply.',
    bullets: ['ATS-style match score', 'Missing and matched keywords', 'Tailored cover letters in one click'],
    Icon: FileSearch,
    screen: <CvMatchScreen />,
  },
  {
    key: 'tracker',
    label: 'Track every application',
    title: 'Application tracker',
    body: 'A simple board for every application, from applied to offer, so nothing slips while you are interviewing in several places.',
    bullets: ['Status updates from companies on Muwaazaf', 'Notes and dates per application', 'Works for jobs found elsewhere too'],
    Icon: ListTodo,
    screen: <TrackerScreen />,
  },
]

const CANDIDATE_TOOLS = [
  { title: 'Salary benchmarks', body: 'Pay ranges by role and city to negotiate with data.', Icon: BarChart3 },
  { title: 'Labour-rights assistant', body: 'Answers grounded in Lebanese labour law.', Icon: Scale },
  { title: 'Interview prep', body: 'Question banks and answers for your target role.', Icon: Sparkles },
  { title: 'Arabic and English', body: 'The whole workspace in both languages.', Icon: Languages },
]

const COMPARISON: Array<{ label: string; values: [string | boolean, string | boolean, string | boolean] }> = [
  { label: 'Job posts per month', values: ['10', '50', 'Unlimited'] },
  { label: 'AI interviews per month', values: ['50', '300', 'Unlimited'] },
  { label: 'Interviewer name, voice, language and tone', values: [true, true, true] },
  { label: 'Focus areas and opening line', values: [true, true, true] },
  { label: 'Edit persona, questions and playbook', values: [false, true, true] },
  { label: 'API nodes to your ATS or HR system', values: [false, false, true] },
  { label: 'Scored reports and transcripts', values: [true, true, true] },
]

// The interview method, as shown on the landing page. Mirrors lib/avatar/interview-method.ts.
const INTERVIEW_STEPS = [
  {
    title: 'A calm opening',
    body: 'A short greeting, the format in plain words and an easy first question. Candidates know they can pause, think or ask for a question again.',
  },
  {
    title: 'Structured core questions',
    body: 'The same competencies for every applicant, taken from the job description: real past examples and “how would you approach…” scenarios.',
  },
  {
    title: 'Follow-ups that listen',
    body: 'When an answer is vague, the interviewer asks what the candidate did, how, and what happened, the way an experienced recruiter would.',
  },
  {
    title: 'A clear close and a written report',
    body: 'The interview ends warmly. The report scores each criterion against fixed bands and cites what was actually said.',
  },
]

const FAQ = [
  {
    q: 'How do I sign up as a company, and how as a job seeker?',
    a: 'Both start at Get started. Choose “Hire talent” for a company account or “Find a job” for a candidate account. Use a different email for each. You sign in at the same page either way, and Muwaazaf takes you to the right dashboard.',
  },
  {
    q: 'Do I need a credit card for the free trial?',
    a: 'No. Company accounts start a 14-day Growth trial and candidates a 14-day Pro trial, without a card. Candidates then keep the free plan; companies choose a plan to keep posting jobs.',
  },
  {
    q: 'What counts as an AI interview on a company plan?',
    a: 'One interview per applicant per job each month. If an applicant restarts the same interview, it does not use another one. Practice interviews that candidates take on their own never count against a company.',
  },
  {
    q: 'Can we name the interviewer and choose how it sounds?',
    a: 'Yes, on every company plan: its name and title, its voice, the interview language, the tone, the length, focus areas and an opening line. On Growth you can also edit the full workflow, including the persona and your hiring playbook.',
  },
  {
    q: 'Does the interview feel like talking to a person?',
    a: 'That is the goal. The interviewer speaks out loud, acknowledges what you said, asks natural follow-ups and keeps its turns short so you do most of the talking. With hands-free on, you just answer: the mic opens when it finishes speaking and your answer is sent after a short pause. You can also type.',
  },
  {
    q: 'How is the score decided?',
    a: 'Each answer is judged on evidence: what you did, how, and the result. Every candidate for a job is scored on the same criteria and the same bands, from “Not yet” to “Strong hire”. Nervousness, accent, grammar and speech-recognition mistakes are not held against you.',
  },
  {
    q: 'Who can see interview reports?',
    a: 'Candidates see their own reports. A company sees reports only for people who applied to its jobs. Company and candidate accounts are kept separate: neither can open the other side’s workspace.',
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

function Cell({ value }: { value: string | boolean }) {
  if (value === true) return <Check className="mx-auto h-4 w-4 text-el-black" aria-label="Included" />
  if (value === false) return <Minus className="mx-auto h-4 w-4 text-el-warm-gray" aria-label="Not included" />
  return <span className="font-semibold text-el-black">{value}</span>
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
            <a href="#faq" className="hover:text-el-black">FAQ</a>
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
        {/* Hero: the platform, both audiences, and a rotating look at the product. */}
        <section className="relative overflow-hidden">
          <div
            className="absolute inset-0 -z-10 opacity-60"
            style={{
              backgroundImage: 'radial-gradient(rgba(0,0,0,0.09) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
              maskImage: 'radial-gradient(ellipse at 50% 30%, black 30%, transparent 75%)',
            }}
          />
          <div className="container mx-auto max-w-[1200px] px-6 pb-24 pt-20 lg:pt-28">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto max-w-3xl text-center"
            >
              <h1 className="text-5xl font-light leading-[1.04] tracking-[-0.02em] md:text-[72px]">
                The hiring platform
                <br />
                <span className="text-el-warm-gray">for both sides of the table.</span>
              </h1>
              <p className="mx-auto mt-7 max-w-2xl text-[18px] leading-[1.6] text-el-dark-gray">
                Companies post jobs, interview every applicant with their own AI interviewer and
                shortlist from scored reports. Job seekers find verified jobs, apply in one click and
                prepare with the tools that get them hired.
              </p>
              <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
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
              <p className="mt-5 text-[13px] text-el-warm-gray">
                14-day free trial · No credit card · Arabic and English ·{' '}
                <Link href="/login" className="font-medium text-el-dark-gray underline-offset-4 hover:underline">
                  Sign in
                </Link>
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto mt-16 max-w-[860px]"
            >
              <ScreenCarousel
                items={[
                  { key: 'dashboard', label: 'Hiring dashboard', screen: <HiringDashboardScreen /> },
                  { key: 'board', label: 'Job board', screen: <JobBoardScreen /> },
                  { key: 'report', label: 'Interview report', screen: <ReportScreen /> },
                ]}
              />
            </motion.div>
          </div>
        </section>

        {/* What the platform gives each side, at a glance. */}
        <section className="border-t bg-el-white py-14 shadow-el-inset-edge">
          <div className="container mx-auto grid max-w-[1200px] gap-6 px-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: 'Verified companies', body: 'Every company is reviewed before it can post.', Icon: ShieldCheck },
              { title: 'Every applicant interviewed', body: 'A consistent, structured interview for each one.', Icon: Mic },
              { title: 'Scored, explainable reports', body: 'Criteria, strengths, gaps and the transcript.', Icon: ClipboardCheck },
              { title: 'Arabic and English', body: 'Interviews and the whole workspace in both.', Icon: Languages },
            ].map(({ title, body, Icon }) => (
              <motion.div key={title} {...reveal} className="flex gap-3">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-el-black" aria-hidden="true" />
                <div>
                  <p className="text-[15px] font-semibold">{title}</p>
                  <p className="mt-1 text-[13.5px] leading-[1.55] text-el-dark-gray">{body}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Marketplace loop */}
        <section id="how" className="scroll-mt-16 border-t bg-el-light-gray py-28 shadow-el-inset-edge">
          <div className="container mx-auto max-w-[1200px] px-6">
            <SectionHeading
              eyebrow="How it works"
              title="One job board. Two journeys."
              body="Companies and job seekers meet on the same verified job board. Pick a side to see the steps."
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
                {flowTrack === 'company' ? 'Create a company account' : 'Create a job-seeker account'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </motion.div>
          </div>
        </section>

        {/* For companies: interactive feature explorer. */}
        <section id="companies" className="scroll-mt-16 border-t py-28 shadow-el-inset-edge">
          <div className="container mx-auto max-w-[1200px] px-6">
            <SectionHeading
              eyebrow="For companies"
              title="Everything from job post to shortlist."
              body="A hiring workspace with an interviewer that carries your company’s name. Explore each part below."
            />
            <FeatureShowcase items={COMPANY_FEATURES} />
            <motion.div {...reveal} className="mt-12 flex justify-center">
              <Link
                href="/signup?type=company"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-el-black px-5 text-[14px] font-semibold text-white hover:bg-el-dark-gray"
              >
                Start a 14-day company trial <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </motion.div>
          </div>
        </section>

        {/* For job seekers: interactive feature explorer. */}
        <section id="candidates" className="scroll-mt-16 border-t bg-el-warm-stone/50 py-28 shadow-el-inset-edge">
          <div className="container mx-auto max-w-[1200px] px-6">
            <SectionHeading
              eyebrow="For job seekers"
              title="Find the job. Ace the interview."
              body="Real jobs from verified companies and the tools to stand out at every step."
            />
            <FeatureShowcase items={CANDIDATE_FEATURES} reverse />
            <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {CANDIDATE_TOOLS.map(({ title, body, Icon }) => (
                <motion.div key={title} {...reveal} className="rounded-[18px] bg-white p-6 shadow-el-card-full">
                  <Icon className="h-5 w-5 text-el-black" aria-hidden="true" />
                  <h3 className="mt-4 text-[16px] font-semibold">{title}</h3>
                  <p className="mt-1.5 text-[14px] leading-[1.6] text-el-dark-gray">{body}</p>
                </motion.div>
              ))}
            </div>
            <motion.div {...reveal} className="mt-12 flex justify-center">
              <Link
                href="/signup"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-el-black px-5 text-[14px] font-semibold text-white hover:bg-el-dark-gray"
              >
                Create a free account <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </motion.div>
          </div>
        </section>

        {/* Interview method */}
        <section id="interview" className="scroll-mt-16 border-t bg-el-near-white py-24 shadow-el-inset-edge">
          <div className="container mx-auto max-w-[1200px] px-6">
            <SectionHeading
              eyebrow="The interview"
              title="Structured like the best hiring teams. Natural like a real call."
              body="Structured interviews, where every candidate gets the same questions and the same scoring, are among the most reliable ways to predict job performance. We pair that with the things that make a conversation feel human."
            />
            <div className="grid items-start gap-10 lg:grid-cols-[1fr_440px]">
              <ol className="relative space-y-3">
                {INTERVIEW_STEPS.map((step, index) => (
                  <motion.li
                    key={step.title}
                    {...reveal}
                    transition={{ ...reveal.transition, delay: index * 0.06 }}
                    className="flex gap-4 rounded-[20px] bg-white p-6 ring-1 ring-black/[0.04]"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0b0b0c] text-[13px] font-semibold text-white">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="text-[16px] font-semibold">{step.title}</h3>
                      <p className="mt-1.5 text-[14px] leading-[1.6] text-el-dark-gray">{step.body}</p>
                    </div>
                  </motion.li>
                ))}
              </ol>

              <motion.figure {...reveal} className="rounded-[24px] bg-white p-6 shadow-el-card ring-1 ring-black/[0.04]">
                <figcaption className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-el-warm-gray">
                  <MessagesSquare className="h-4 w-4" aria-hidden="true" />
                  A follow-up, in practice
                </figcaption>
                <div className="mt-5 space-y-3 text-[14px] leading-[1.55]">
                  <p className="max-w-[90%] rounded-2xl rounded-ss-sm bg-el-near-white px-4 py-3">
                    <span className="block text-[11px] font-semibold text-el-warm-gray">Sara · interviewer</span>
                    Tell me about a time you improved the performance of a system.
                  </p>
                  <p className="ms-auto max-w-[90%] rounded-2xl rounded-se-sm bg-[#0b0b0c] px-4 py-3 text-white">
                    <span className="block text-[11px] font-semibold text-white/60">Candidate</span>
                    We had a slow payments API and we fixed it.
                  </p>
                  <p className="max-w-[90%] rounded-2xl rounded-ss-sm bg-el-near-white px-4 py-3">
                    <span className="block text-[11px] font-semibold text-el-warm-gray">Sara · interviewer</span>
                    Okay, a slow payments API. What did you personally change, and how much faster did it get?
                  </p>
                </div>
                <ul className="mt-6 space-y-2 border-t pt-5 text-[13px] text-el-dark-gray">
                  {[
                    'Acknowledges the answer, then asks for the missing piece',
                    'One short question at a time, so the candidate does the talking',
                    'Never hints at how well the candidate is doing',
                  ].map((item) => (
                    <li key={item} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-el-black" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </motion.figure>
            </div>
          </div>
        </section>

        {/* Trust */}
        <section className="border-t py-24 shadow-el-inset-edge">
          <div className="container mx-auto max-w-[1200px] px-6">
            <SectionHeading eyebrow="Fair and private" title="Built for trust on both sides." />
            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  title: 'The same interview for everyone',
                  body: 'Every applicant to a job gets the same structure, focus areas and scoring criteria, so you compare like with like.',
                  Icon: Scale,
                },
                {
                  title: 'Separate workspaces',
                  body: 'Company and candidate accounts are kept apart. Companies only ever see people who applied to their own jobs.',
                  Icon: EyeOff,
                },
                {
                  title: 'Secured by design',
                  body: 'Reports are written on the server and cannot be edited from the browser. API keys never leave the platform.',
                  Icon: Lock,
                },
              ].map(({ title, body, Icon }) => (
                <motion.div key={title} {...reveal} className="rounded-[20px] bg-el-near-white p-7 ring-1 ring-black/[0.04]">
                  <Icon className="h-5 w-5 text-el-black" aria-hidden="true" />
                  <h3 className="mt-4 text-[17px] font-semibold">{title}</h3>
                  <p className="mt-2 text-[14px] leading-[1.6] text-el-dark-gray">{body}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-16 border-t bg-el-light-gray py-28 shadow-el-inset-edge">
          <div className="container mx-auto max-w-[1100px] px-6">
            <SectionHeading
              eyebrow="Pricing"
              title="Start free. Upgrade when it works for you."
              body="Every account begins with a 14-day trial of a paid plan. No credit card required."
            />
            <TrackToggle track={priceTrack} onChange={setPriceTrack} />
            <PlanGrid audience={priceTrack} mode="marketing" />

            {priceTrack === 'company' ? (
              <motion.div {...reveal} className="mt-14 overflow-x-auto rounded-[20px] bg-white shadow-el-card-full">
                <table className="w-full min-w-[620px] text-[14px]">
                  <caption className="sr-only">Company plan comparison</caption>
                  <thead>
                    <tr className="border-b border-black/[0.06] text-[13px] text-el-warm-gray">
                      <th scope="col" className="p-4 text-start font-medium">Compare plans</th>
                      <th scope="col" className="p-4 font-semibold text-el-black">Starter</th>
                      <th scope="col" className="p-4 font-semibold text-el-black">Growth</th>
                      <th scope="col" className="p-4 font-semibold text-el-black">Enterprise</th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARISON.map((row) => (
                      <tr key={row.label} className="border-b border-black/[0.04] last:border-0">
                        <th scope="row" className="p-4 text-start font-normal text-el-dark-gray">{row.label}</th>
                        {row.values.map((value, index) => (
                          <td key={index} className="p-4 text-center">
                            <Cell value={value} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </motion.div>
            ) : null}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-16 border-t py-24 shadow-el-inset-edge">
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
              <span className="text-white/55">starts here.</span>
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
