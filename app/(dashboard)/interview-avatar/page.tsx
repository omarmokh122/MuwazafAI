'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  ClipboardList,
  FileText,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/components/providers/language-provider'
import { useUserProfile } from '@/lib/store/user-profile'
import { RealAvatar } from '@/components/avatar/real-avatar'
import { useNadiaVoice } from '@/components/avatar/use-nadia-voice'
import { MicMeter } from '@/components/avatar/mic-meter'
import { jobToDescription, readJobParam } from '@/lib/jobs/format'
import type { JobRecord } from '@/lib/jobs/types'
import type { AvatarEvaluation } from '@/lib/avatar/schemas'

type Role = 'interviewer' | 'candidate'
type Message = { role: Role; text: string }
// A pause this long after speech ends the candidate's turn in hands-free mode. Long enough
// to think mid-answer, short enough not to feel like dead air.
const ANSWER_PAUSE_MS = 2800

type Status = 'idle' | 'starting' | 'thinking' | 'speaking' | 'listening' | 'evaluating' | 'done'

type AgentMeta = {
  name: string
  tagline: string
  language: 'en' | 'ar'
  voiceRate: number
  maxTurns: number
  voice?: string | null
  tone?: 'warm' | 'balanced' | 'rigorous' | null
}

type Alternative = { transcript: string }
type RecognitionResult = { isFinal: boolean; 0: Alternative; length: number }
type RecognitionResultList = { length: number; [index: number]: RecognitionResult }
type RecognitionEvent = { resultIndex: number; results: RecognitionResultList }
type RecognitionError = { error?: string }
type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: RecognitionError) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type RecognitionCtor = new () => SpeechRecognitionLike

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const scoped = window as unknown as {
    SpeechRecognition?: RecognitionCtor
    webkitSpeechRecognition?: RecognitionCtor
  }
  return scoped.SpeechRecognition ?? scoped.webkitSpeechRecognition ?? null
}

const COPY = {
  en: {
    eyebrow: 'Live voice practice',
    title: 'Interview with an avatar',
    subtitle:
      'A real conversation, spoken aloud. Answer naturally — your interviewer listens, follows up, and scores you at the end.',
    roleLabel: 'Role you are targeting',
    rolePlaceholder: 'e.g. Frontend Developer',
    history: 'My interview reports',
    jobLabel: 'Job description (optional)',
    jobPlaceholder:
      'Paste the role’s requirements, responsibilities, and skills. The interviewer will build technical questions from this.',
    jobHint: 'The interviewer turns the requirements and skills into role-specific technical questions.',
    jobAttached: 'Tailored to',
    clearJob: 'Clear',
    criteria: 'Score breakdown',
    saved: 'Saved to your reports',
    openReport: 'Open report',
    saveFailed:
      'The score is ready, but the report could not be saved. Apply supabase/migrations/0003_interview_reports.sql and try again.',
    start: 'Start interview',
    starting: 'Connecting…',
    listening: 'Listening',
    callEnded: 'Interview ended',
    waitingRoom: 'Your interviewer is ready to meet you',
    thinkingLabel: 'is thinking',
    interviewingFor: 'Interviewing for',
    nadiaTitle: 'AI interviewer · Muwaazaf',
    thinking: 'Thinking',
    speaking: 'Speaking',
    idle: 'Ready',
    done: 'Complete',
    yourAnswer: 'Your answer',
    handsFree: 'Hands-free',
    handsFreeHint: 'The mic opens when the interviewer finishes, and your answer is sent after a short pause.',
    answerPlaceholder: 'Speak with the mic, or type your answer…',
    send: 'Send answer',
    finish: 'Finish & get score',
    scoring: 'Scoring…',
    restart: 'Start over',
    micOn: 'Speak your answer',
    micOff: 'Stop recording',
    mute: 'Mute voice',
    unmute: 'Unmute voice',
    cameraOn: 'Turn camera on',
    cameraOff: 'Turn camera off',
    cameraDenied: 'Camera access was denied. Allow it in your browser to show yourself during the interview.',
    voiceNote:
      'Voice input uses your browser speech engine. If it is unavailable, type your answer instead.',
    micDenied: 'Microphone access was denied. Allow it in your browser, or type your answer.',
    noVoice: 'Voice input is not supported in this browser. Type your answer instead.',
    error: 'Something went wrong. Please try again.',
    disabled: 'This interviewer is temporarily unavailable. Please try again later.',
    transcript: 'Conversation',
    empty: 'Start the interview to hear your first question.',
    turnOf: (a: number, b: number) => `Question ${Math.min(a, b)} of ${b}`,
    score: 'Overall score',
    strengths: 'What worked',
    improvements: 'What to improve',
    retry: 'Practice again',
    back: 'Back to dashboard',
  },
  ar: {
    eyebrow: 'تدريب صوتي مباشر',
    title: 'مقابلة مع أفاتار',
    subtitle:
      'محادثة حقيقية بصوت مسموع. أجب بطبيعتك — المدربة تسمعك وتتابع معك وتقيّمك في النهاية.',
    roleLabel: 'الوظيفة المستهدفة',
    rolePlaceholder: 'مثال: مطوّر واجهات أمامية',
    history: 'تقارير مقابلاتي',
    jobLabel: 'وصف الوظيفة (اختياري)',
    jobPlaceholder:
      'الصق متطلبات الوظيفة ومسؤولياتها ومهاراتها. سيبني المحاور أسئلة تقنية من هذا الوصف.',
    jobHint: 'يحوّل المحاور المتطلبات والمهارات إلى أسئلة تقنية خاصة بالوظيفة.',
    jobAttached: 'مخصصة لـ',
    clearJob: 'مسح',
    criteria: 'تفصيل الدرجات',
    saved: 'تم الحفظ في تقاريرك',
    openReport: 'افتح التقرير',
    saveFailed:
      'النتيجة جاهزة لكن تعذّر حفظ التقرير. طبّق ملف الترحيل 0003 ثم حاول مجددًا.',
    start: 'ابدأ المقابلة',
    starting: 'جارٍ الاتصال…',
    listening: 'أستمع',
    callEnded: 'انتهت المقابلة',
    waitingRoom: 'المحاور جاهز لمقابلتك',
    thinkingLabel: 'يفكّر',
    interviewingFor: 'مقابلة لصالح',
    nadiaTitle: 'محاور ذكي · موظّف',
    thinking: 'تفكّر',
    speaking: 'تتحدث',
    idle: 'جاهز',
    done: 'مكتمل',
    yourAnswer: 'إجابتك',
    handsFree: 'بدون استخدام اليدين',
    handsFreeHint: 'يفتح الميكروفون عندما ينتهي المحاور، وتُرسل إجابتك بعد توقف قصير.',
    answerPlaceholder: 'تحدّث عبر الميكروفون أو اكتب إجابتك…',
    send: 'أرسل الإجابة',
    finish: 'أنهِ واحصل على التقييم',
    scoring: 'جارٍ التقييم…',
    restart: 'ابدأ من جديد',
    micOn: 'تحدّث بإجابتك',
    micOff: 'إيقاف التسجيل',
    mute: 'كتم الصوت',
    unmute: 'تشغيل الصوت',
    cameraOn: 'تشغيل الكاميرا',
    cameraOff: 'إيقاف الكاميرا',
    cameraDenied: 'تم رفض الوصول إلى الكاميرا. اسمح به من المتصفح لإظهار نفسك أثناء المقابلة.',
    voiceNote:
      'يعتمد الإدخال الصوتي على محرّك المتصفح. إن لم يتوفر، اكتب إجابتك بدلًا من ذلك.',
    micDenied: 'تم رفض الوصول إلى الميكروفون. اسمح به من المتصفح أو اكتب إجابتك.',
    noVoice: 'الإدخال الصوتي غير مدعوم في هذا المتصفح. اكتب إجابتك.',
    error: 'حدث خطأ ما. حاول مرة أخرى.',
    disabled: 'هذه المدربة غير متاحة مؤقتًا. حاول لاحقًا.',
    transcript: 'المحادثة',
    empty: 'ابدأ المقابلة لسماع سؤالك الأول.',
    turnOf: (a: number, b: number) => `السؤال ${Math.min(a, b)} من ${b}`,
    score: 'النتيجة الإجمالية',
    strengths: 'ما نجح',
    improvements: 'ما يجب تحسينه',
    retry: 'تدرّب مرة أخرى',
    back: 'العودة إلى لوحة التحكم',
  },
} as const

function CallTimer({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000))
  const label = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  return <span className="tabular-nums text-white/85">{label}</span>
}

export default function InterviewAvatarPage() {
  const { lang } = useI18n()
  const { targetRole } = useUserProfile()
  const copy = COPY[lang === 'ar' ? 'ar' : 'en']

  const [role, setRole] = useState(targetRole || '')
  const [status, setStatus] = useState<Status>('idle')
  const [messages, setMessages] = useState<Message[]>([])
  const [answer, setAnswer] = useState('')
  const [interim, setInterim] = useState('')
  const [agent, setAgent] = useState<AgentMeta | null>(null)
  const [evaluation, setEvaluation] = useState<AvatarEvaluation | null>(null)
  const [error, setError] = useState('')
  const [muted, setMuted] = useState(false)
  const [micActive, setMicActive] = useState(false)
  const [cameraOn, setCameraOn] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)
  const [jobTitle, setJobTitle] = useState<string | null>(null)
  const [companyName, setCompanyName] = useState<string | null>(null)
  const [jobDescription, setJobDescription] = useState('')
  const sessionTokenRef = useRef<string | null>(null)
  const [savedReport, setSavedReport] = useState<{ id: string; createdAt: string } | null>(null)
  const [saveWarning, setSaveWarning] = useState('')

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const mutedRef = useRef(false)
  // Hands-free turn-taking: like a real call, the candidate just talks. The mic opens when the
  // interviewer stops speaking and the answer is sent after a pause of ANSWER_PAUSE_MS.
  const [handsFree, setHandsFree] = useState(true)
  const handsFreeRef = useRef(true)
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sendAnswerRef = useRef<() => void>(() => {})
  const startListeningRef = useRef<() => void>(() => {})
  const turnsLeftRef = useRef(true)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const cameraStreamRef = useRef<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const micLevelRef = useRef(0)
  const voice = useNadiaVoice()
  const [callStartedAt, setCallStartedAt] = useState<number | null>(null)

  useEffect(() => {
    mutedRef.current = muted
  }, [muted])

  useEffect(() => {
    handsFreeRef.current = handsFree
    if (!handsFree && silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
  }, [handsFree])

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort()
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop())
      cameraStreamRef.current = null
    }
  }, [])

  useEffect(() => {
    if (cameraOn && videoRef.current && cameraStreamRef.current) {
      videoRef.current.srcObject = cameraStreamRef.current
    }
  }, [cameraOn])

  useEffect(() => {
    const jobParam = readJobParam()
    if (!jobParam) return
    let cancelled = false
    fetch(`/api/jobs/${jobParam}`, { credentials: 'same-origin' })
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          job?: JobRecord
          companyName?: string
        }
        if (cancelled || !response.ok || !data.job) return
        setJobId(jobParam)
        setJobTitle(data.job.title)
        setCompanyName(data.companyName ?? null)
        setRole((current) => current || data.job?.title || '')
        setJobDescription(
          (current) => current || jobToDescription(data.job as JobRecord, data.companyName)
        )
      })
      .catch(() => {
        // The interview still works without a prefilled job description.
      })
    return () => {
      cancelled = true
    }
  }, [])

  function clearJob() {
    setJobId(null)
    setJobTitle(null)
    setCompanyName(null)
    setJobDescription('')
  }

  function stopCamera() {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop())
    cameraStreamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setCameraOn(false)
  }

  async function toggleCamera() {
    if (cameraOn) {
      stopCamera()
      return
    }
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      })
      cameraStreamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
      setCameraOn(true)
    } catch {
      setError(copy.cameraDenied)
    }
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, interim, evaluation])

  const candidateCount = messages.filter((message) => message.role === 'candidate').length
  const maxTurns = agent?.maxTurns ?? 5

  function stopSpeaking() {
    voice.stop()
    setStatus((current) => (current === 'speaking' ? 'idle' : current))
  }

  function speak(text: string, meta?: AgentMeta) {
    if (mutedRef.current) return
    const active = meta ?? agent
    void voice.speak(text, {
      language: active?.language === 'ar' ? 'ar' : 'en',
      rate: active?.voiceRate ?? 1,
      voice: active?.voice ?? null,
      tone: active?.tone ?? null,
      onStart: () => setStatus('speaking'),
      onEnd: () => {
        setStatus((current) => (current === 'speaking' ? 'idle' : current))
        if (handsFreeRef.current && turnsLeftRef.current) startListeningRef.current()
      },
    })
  }

  async function callAgent(body: {
    mode: 'start' | 'reply' | 'evaluate'
    role?: string
    jobId?: string
    jobDescription?: string
    transcript?: Message[]
  }): Promise<{
    reply?: string
    sessionToken?: string
    agent?: AgentMeta
    evaluation?: AvatarEvaluation
    saved?: { id: string; createdAt: string } | null
    saveWarning?: string | null
  }> {
    const response = await fetch('/api/agents/avatar', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, sessionToken: sessionTokenRef.current ?? undefined }),
    })

    const data = (await response.json().catch(() => ({}))) as {
      reply?: string
      sessionToken?: string
      agent?: AgentMeta
      evaluation?: AvatarEvaluation
      saved?: { id: string; createdAt: string } | null
      saveWarning?: string | null
      error?: string
    }

    if (!response.ok) {
      throw new Error(response.status === 503 ? copy.disabled : data.error || copy.error)
    }
    if (data.sessionToken) sessionTokenRef.current = data.sessionToken
    return data
  }

  async function startInterview() {
    setError('')
    setEvaluation(null)
    setMessages([])
    setAnswer('')
    setInterim('')
    setSavedReport(null)
    setSaveWarning('')
    setStatus('starting')
    stopSpeaking()
    voice.prime()
    sessionTokenRef.current = null

    try {
      const data = await callAgent({
        mode: 'start',
        role: role.trim() || undefined,
        jobId: jobId ?? undefined,
        jobDescription: jobDescription.trim() || undefined,
      })
      if (!data.reply || !data.agent) throw new Error(copy.error)
      setCallStartedAt(Date.now())
      setAgent(data.agent)
      setMessages([{ role: 'interviewer', text: data.reply }])
      setStatus('idle')
      speak(data.reply, data.agent)
    } catch (caught) {
      setStatus('idle')
      setError(caught instanceof Error ? caught.message : copy.error)
    }
  }

  function startListening() {
    const Ctor = getRecognitionCtor()
    if (!Ctor) {
      setError(copy.noVoice)
      return
    }

    stopSpeaking()
    setError('')

    const recognition = new Ctor()
    recognitionRef.current = recognition
    recognition.lang = (agent?.language ?? (lang === 'ar' ? 'ar' : 'en')) === 'ar' ? 'ar-LB' : 'en-US'
    recognition.continuous = true
    recognition.interimResults = true

    recognition.onresult = (event) => {
      let finalText = ''
      let partial = ''
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index]
        if (!result) continue
        const transcript = result[0]?.transcript ?? ''
        if (result.isFinal) finalText += ` ${transcript}`
        else partial += transcript
      }
      if (finalText.trim()) {
        const cleaned = finalText.trim()
        setAnswer((current) => (current ? `${current} ${cleaned}` : cleaned))
      }
      setInterim(partial)

      // Any speech resets the pause timer; only a real pause after speech ends the turn.
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
      if (handsFreeRef.current && (finalText.trim() || partial.trim())) {
        silenceTimerRef.current = setTimeout(() => sendAnswerRef.current(), ANSWER_PAUSE_MS)
      }
    }

    recognition.onerror = (event) => {
      setMicActive(false)
      setStatus((current) => (current === 'listening' ? 'idle' : current))
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError(copy.micDenied)
      }
    }

    recognition.onend = () => {
      setMicActive(false)
      setInterim('')
      setStatus((current) => (current === 'listening' ? 'idle' : current))
    }

    try {
      recognition.start()
      setMicActive(true)
      setStatus('listening')
    } catch {
      setError(copy.error)
    }
  }

  function stopListening() {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
    recognitionRef.current?.stop()
    setMicActive(false)
    setInterim('')
    setStatus((current) => (current === 'listening' ? 'idle' : current))
  }

  async function sendAnswer() {
    const text = answer.trim()
    if (!text || status === 'thinking' || status === 'starting' || status === 'evaluating') return

    stopListening()
    stopSpeaking()
    setError('')
    setAnswer('')
    setInterim('')

    const nextMessages: Message[] = [...messages, { role: 'candidate', text }]
    setMessages(nextMessages)
    setStatus('thinking')

    try {
      const data = await callAgent({
        mode: 'reply',
        role: role.trim() || undefined,
        jobId: jobId ?? undefined,
        jobDescription: jobDescription.trim() || undefined,
        transcript: nextMessages,
      })
      if (!data.reply) throw new Error(copy.error)
      setMessages([...nextMessages, { role: 'interviewer', text: data.reply }])
      setStatus('idle')
      speak(data.reply)
    } catch (caught) {
      setStatus('idle')
      setError(caught instanceof Error ? caught.message : copy.error)
    }
  }

  useEffect(() => {
    sendAnswerRef.current = () => void sendAnswer()
    startListeningRef.current = startListening
    turnsLeftRef.current = !evaluation && status !== 'done' && candidateCount < maxTurns
  })

  async function finishInterview() {
    if (messages.filter((message) => message.role === 'candidate').length === 0) return
    stopListening()
    stopSpeaking()
    setError('')
    setStatus('evaluating')
    setSavedReport(null)
    setSaveWarning('')

    try {
      const data = await callAgent({
        mode: 'evaluate',
        role: role.trim() || undefined,
        jobId: jobId ?? undefined,
        jobDescription: jobDescription.trim() || undefined,
        transcript: messages,
      })
      if (!data.evaluation) throw new Error(copy.error)
      setEvaluation(data.evaluation)
      setSavedReport(data.saved ?? null)
      if (!data.saved) setSaveWarning(copy.saveFailed)
      setStatus('done')
    } catch (caught) {
      setStatus('idle')
      setError(caught instanceof Error ? caught.message : copy.error)
    }
  }

  const lastQuestion = [...messages].reverse().find((message) => message.role === 'interviewer')?.text ?? ''

  const statusLabel =
    status === 'speaking'
      ? copy.speaking
      : status === 'thinking' || status === 'starting'
        ? copy.thinking
        : status === 'listening'
          ? copy.listening
          : status === 'evaluating'
            ? copy.scoring
            : status === 'done'
              ? copy.done
              : copy.idle

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-el-warm-gray hover:text-el-black"
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            {copy.back}
          </Link>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
            {copy.eyebrow}
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-el-black md:text-[30px]">
            {copy.title}
          </h1>
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-el-dark-gray">
            {copy.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/interviews"
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[11.5px] font-medium text-el-dark-gray shadow-el-card ring-1 ring-black/[0.03] hover:text-el-black"
          >
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            {copy.history}
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {statusLabel}
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="space-y-3 lg:col-span-2">
          <div className="relative overflow-hidden rounded-2xl bg-[#0e0e15] text-white shadow-el-card">
            <div className="relative aspect-[4/5] w-full">
              <RealAvatar
                status={status}
                levelRef={micLevelRef}
                speechRef={voice.signalRef}
                label={`${agent?.name ?? 'Nadia'}, ${lang === 'ar' ? 'المحاورة' : 'interviewer'}`}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0b0c] via-transparent to-black/30" />

              {/* Call chrome: live badge, timer and connection, like a real video interview. */}
              <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3 text-[11px] font-medium">
                {callStartedAt && status !== 'done' ? (
                  <span className="flex items-center gap-2 rounded-full bg-black/55 px-2.5 py-1 backdrop-blur">
                    <span className="flex items-center gap-1 font-bold tracking-[0.08em] text-red-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-red-500" /> LIVE
                    </span>
                    <CallTimer startedAt={callStartedAt} />
                  </span>
                ) : (
                  <span className="rounded-full bg-black/55 px-2.5 py-1 backdrop-blur">
                    {status === 'done' ? copy.callEnded : copy.waitingRoom}
                  </span>
                )}
                <span className="flex items-end gap-[2px] rounded-full bg-black/55 px-2 py-1.5 backdrop-blur" aria-hidden="true">
                  {[5, 7, 9, 11].map((height) => (
                    <span key={height} className="w-[3px] rounded-sm bg-emerald-400" style={{ height }} />
                  ))}
                </span>
              </div>

              {micActive ? (
                <span className="absolute start-4 top-14 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-[11px] font-medium backdrop-blur">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-70" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-red-400" />
                  </span>
                  {copy.listening}
                  <MicMeter active={micActive} levelRef={micLevelRef} />
                </span>
              ) : status === 'thinking' || status === 'starting' ? (
                <span className="absolute start-4 top-14 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-[11px] font-medium backdrop-blur">
                  <span className="flex gap-1" aria-hidden="true">
                    {[0, 150, 300].map((delay) => (
                      <span
                        key={delay}
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/80"
                        style={{ animationDelay: `${delay}ms` }}
                      />
                    ))}
                  </span>
                  {agent?.name ?? (lang === 'ar' ? 'المحاور' : 'Interviewer')} {copy.thinkingLabel}
                </span>
              ) : status === 'speaking' ? (
                <span className="absolute start-4 top-14 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-[11px] font-medium backdrop-blur">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                  </span>
                  {copy.speaking}
                </span>
              ) : null}

              {cameraOn ? (
                <div className="absolute end-3 top-14 h-28 w-20 overflow-hidden rounded-xl border border-white/20 bg-black/40 shadow-lg">
                  <video
                    ref={videoRef}
                    muted
                    autoPlay
                    playsInline
                    className="h-full w-full -scale-x-100 object-cover"
                  />
                </div>
              ) : null}

              <div className="absolute inset-x-0 bottom-0 space-y-3 p-4">
                {status === 'speaking' && lastQuestion ? (
                  <p
                    aria-live="polite"
                    className="mx-auto line-clamp-3 max-w-[92%] rounded-lg bg-black/65 px-3 py-2 text-center text-[13px] leading-snug text-white backdrop-blur"
                  >
                    {lastQuestion}
                  </p>
                ) : null}
                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold">{agent?.name ?? 'Nadia'}</p>
                    <p className="truncate text-[11.5px] text-white/65">
                      {companyName
                        ? `${copy.interviewingFor} ${companyName}`
                        : (agent?.tagline ?? copy.nadiaTitle)}
                    </p>
                  </div>
                  {micActive ? null : (
                    <span className="shrink-0 rounded-md bg-white/10 px-2 py-1 text-[10.5px] text-white/75 backdrop-blur">
                      {muted ? copy.unmute : 'HD'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-el-card ring-1 ring-black/[0.03]">
            {messages.length === 0 && status !== 'starting' ? (
              <div className="space-y-3">
                <label htmlFor="avatar-role" className="block text-[12px] font-medium text-el-dark-gray">
                  {copy.roleLabel}
                </label>
                <input
                  id="avatar-role"
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  placeholder={copy.rolePlaceholder}
                  maxLength={120}
                  className="h-10 w-full rounded-xl border border-el-border-light bg-white px-3 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-el-black/20"
                />
                {jobTitle ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-el-near-white px-3 py-2">
                    <span className="flex min-w-0 items-center gap-1.5 text-[11.5px] text-el-dark-gray">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-el-warm-gray" aria-hidden="true" />
                      <span className="truncate">
                        {copy.jobAttached} {jobTitle}
                        {companyName ? ` · ${companyName}` : ''}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={clearJob}
                      className="shrink-0 text-[11px] font-medium text-el-warm-gray hover:text-el-black"
                    >
                      {copy.clearJob}
                    </button>
                  </div>
                ) : null}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="avatar-jd" className="text-[12px] font-medium text-el-dark-gray">
                      {copy.jobLabel}
                    </label>
                    <span className="text-[10px] tabular-nums text-el-warm-gray">
                      {jobDescription.length}/8000
                    </span>
                  </div>
                  <textarea
                    id="avatar-jd"
                    rows={4}
                    value={jobDescription}
                    onChange={(event) => setJobDescription(event.target.value)}
                    readOnly={Boolean(jobId)}
                    maxLength={8000}
                    placeholder={copy.jobPlaceholder}
                    className="w-full resize-none rounded-xl border border-el-border-light bg-white px-3 py-2 text-[12.5px] leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-el-black/20"
                  />
                  <p className="text-[10.5px] leading-relaxed text-el-warm-gray">{copy.jobHint}</p>
                </div>
                <Button
                  onClick={startInterview}
                  className="h-10 w-full rounded-xl bg-[#0b0b0c] text-[12.5px] font-semibold text-white shadow-none hover:bg-el-dark-gray"
                >
                  <Sparkles className="me-2 h-4 w-4" aria-hidden="true" />
                  {copy.start}
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  onClick={micActive ? stopListening : startListening}
                  disabled={status === 'thinking' || status === 'starting' || status === 'evaluating' || status === 'done'}
                  className={
                    micActive
                      ? 'h-9 rounded-xl bg-red-600 text-[12px] font-semibold text-white shadow-none hover:bg-red-700'
                      : 'h-9 rounded-xl bg-el-black text-[12px] font-semibold text-white shadow-none hover:bg-el-dark-gray'
                  }
                >
                  {micActive ? (
                    <MicOff className="me-2 h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Mic className="me-2 h-4 w-4" aria-hidden="true" />
                  )}
                  {micActive ? copy.micOff : copy.micOn}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (muted) {
                      setMuted(false)
                      mutedRef.current = false
                    } else {
                      setMuted(true)
                      mutedRef.current = true
                      stopSpeaking()
                    }
                  }}
                  className="h-9 rounded-xl border-el-border-light bg-white px-3 text-[12px] font-medium text-el-black shadow-none hover:bg-el-near-white"
                >
                  {muted ? (
                    <VolumeX className="me-1.5 h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="me-1.5 h-4 w-4" aria-hidden="true" />
                  )}
                  {muted ? copy.unmute : copy.mute}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={toggleCamera}
                  className="h-9 rounded-xl border-el-border-light bg-white px-3 text-[12px] font-medium text-el-black shadow-none hover:bg-el-near-white"
                >
                  {cameraOn ? (
                    <CameraOff className="me-1.5 h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Camera className="me-1.5 h-4 w-4" aria-hidden="true" />
                  )}
                  {cameraOn ? copy.cameraOff : copy.cameraOn}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => speak(lastQuestion)}
                  disabled={status === 'speaking' || messages.length === 0}
                  className="h-9 rounded-xl border-el-border-light bg-white px-3 text-[12px] font-medium text-el-black shadow-none hover:bg-el-near-white"
                  aria-label={copy.speaking}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </Button>
                {micActive ? (
                  <Button
                    type="button"
                    onClick={stopListening}
                    className="h-9 rounded-xl bg-el-black px-3 text-[12px] font-semibold text-white shadow-none"
                  >
                    <Square className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    {copy.micOff}
                  </Button>
                ) : null}
              </div>
            )}

            {messages.length > 0 ? (
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/[0.05] pt-3">
                <span className="text-[11px] text-el-warm-gray">
                  {copy.turnOf(candidateCount + 1, maxTurns)}
                </span>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      stopListening()
                      stopSpeaking()
                      setMessages([])
                      setEvaluation(null)
                      setAgent(null)
                      setCallStartedAt(null)
                      setAnswer('')
                      setStatus('idle')
                      setError('')
                      setSavedReport(null)
                      setSaveWarning('')
                    }}
                    className="h-8 rounded-lg px-2.5 text-[11.5px] font-medium text-el-dark-gray hover:bg-el-near-white"
                  >
                    {copy.restart}
                  </Button>
                  <Button
                    type="button"
                    onClick={finishInterview}
                    disabled={
                      candidateCount === 0 ||
                      status === 'evaluating' ||
                      status === 'thinking' ||
                      Boolean(evaluation)
                    }
                    className="h-8 rounded-lg bg-emerald-600 px-3 text-[11.5px] font-semibold text-white shadow-none hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {status === 'evaluating' ? (
                      <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {status === 'evaluating' ? copy.scoring : copy.finish}
                  </Button>
                </div>
              </div>
            ) : null}

            <p className="mt-3 text-[10.5px] leading-relaxed text-el-warm-gray">{copy.voiceNote}</p>
          </div>
        </section>

        <section className="flex min-h-[520px] flex-col rounded-2xl bg-white p-4 shadow-el-card ring-1 ring-black/[0.03] lg:col-span-3">
          <div className="flex items-center justify-between border-b border-black/[0.05] pb-2.5">
            <h2 className="text-[14px] font-semibold text-el-black">{copy.transcript}</h2>
            {agent ? (
              <span className="text-[11px] text-el-warm-gray">
                {agent.name} · {agent.language === 'ar' ? 'AR' : 'EN'}
              </span>
            ) : null}
          </div>

          <div className="scrollbar-thin mt-3 flex-1 space-y-3 overflow-y-auto pe-1">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-el-border-light bg-el-near-white/50 px-6 py-10 text-center">
                <Mic className="h-6 w-6 text-el-warm-gray" aria-hidden="true" />
                <p className="mt-3 max-w-xs text-[12.5px] leading-relaxed text-el-dark-gray">{copy.empty}</p>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={
                    message.role === 'interviewer'
                      ? 'flex gap-2.5'
                      : 'flex flex-row-reverse gap-2.5'
                  }
                >
                  <span
                    className={
                      message.role === 'interviewer'
                        ? 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0b0b0c] text-[10px] font-semibold text-white'
                        : 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-el-light-gray text-[10px] font-semibold text-el-dark-gray'
                    }
                    aria-hidden="true"
                  >
                    {message.role === 'interviewer' ? 'AI' : 'You'}
                  </span>
                  <div
                    className={
                      message.role === 'interviewer'
                        ? 'max-w-[85%] rounded-2xl bg-el-near-white px-3.5 py-2.5 text-[13px] leading-relaxed text-el-black'
                        : 'max-w-[85%] rounded-2xl bg-[#0b0b0c] px-3.5 py-2.5 text-[13px] leading-relaxed text-white'
                    }
                  >
                    {message.text}
                  </div>
                </div>
              ))
            )}

            {status === 'thinking' || status === 'starting' ? (
              <div className="flex items-center gap-2 text-[12px] text-el-warm-gray">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                {copy.thinking}
              </div>
            ) : null}

            {interim ? (
              <div className="flex flex-row-reverse gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-el-light-gray text-[10px] font-semibold text-el-dark-gray">
                  You
                </span>
                <div className="max-w-[85%] rounded-2xl border border-dashed border-el-border-light bg-white px-3.5 py-2.5 text-[13px] italic leading-relaxed text-el-warm-gray">
                  {interim}
                </div>
              </div>
            ) : null}

            {evaluation ? (
              <div className="mt-2 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700">
                      {copy.score}
                    </p>
                    <p className="mt-1 text-[13px] font-medium text-emerald-900">{evaluation.verdict}</p>
                  </div>
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[20px] font-semibold text-emerald-700 shadow-el-card">
                    {Math.round(evaluation.score)}
                  </div>
                </div>
                <p className="mt-3 text-[12.5px] leading-relaxed text-el-dark-gray">{evaluation.summary}</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700">
                      {copy.strengths}
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[12px] leading-relaxed text-el-dark-gray">
                      {evaluation.strengths.map((item) => (
                        <li key={item} className="flex gap-1.5">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-700">
                      {copy.improvements}
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[12px] leading-relaxed text-el-dark-gray">
                      {evaluation.improvements.map((item) => (
                        <li key={item} className="flex gap-1.5">
                          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                {evaluation.criteria.length > 0 ? (
                  <div className="mt-4 rounded-xl bg-white/70 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700">
                      {copy.criteria}
                    </p>
                    <div className="mt-2 space-y-2">
                      {evaluation.criteria.map((criterion) => (
                        <div key={criterion.label}>
                          <div className="flex items-center justify-between gap-2 text-[11.5px]">
                            <span className="font-medium text-el-black">{criterion.label}</span>
                            <span className="tabular-nums text-el-dark-gray">
                              {Math.round(criterion.score)}
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-emerald-100">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${Math.min(100, Math.max(0, criterion.score))}%` }}
                            />
                          </div>
                          {criterion.note ? (
                            <p className="mt-0.5 text-[10.5px] leading-relaxed text-el-warm-gray">
                              {criterion.note}
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {savedReport ? (
                  <Link
                    href={`/interviews/${savedReport.id}`}
                    className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                    {copy.saved} · {copy.openReport}
                  </Link>
                ) : saveWarning ? (
                  <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] leading-relaxed text-amber-800">
                    {copy.saveFailed}
                  </p>
                ) : null}

                <Button
                  type="button"
                  onClick={() => {
                    setEvaluation(null)
                    setMessages([])
                    setAgent(null)
                    setAnswer('')
                    setStatus('idle')
                    setSavedReport(null)
                    setSaveWarning('')
                  }}
                  className="mt-4 h-9 rounded-lg bg-[#0b0b0c] px-3.5 text-[12px] font-semibold text-white shadow-none hover:bg-el-dark-gray"
                >
                  <RotateCcw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  {copy.retry}
                </Button>
              </div>
            ) : null}

            <div ref={bottomRef} />
          </div>

          {error ? (
            <p role="alert" className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
              {error}
            </p>
          ) : null}

          {messages.length > 0 && !evaluation ? (
            <div className="mt-3 border-t border-black/[0.05] pt-3">
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <label htmlFor="avatar-answer" className="text-[11px] font-medium text-el-warm-gray">
                  {copy.yourAnswer}
                </label>
                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-el-warm-gray" title={copy.handsFreeHint}>
                  <input
                    type="checkbox"
                    checked={handsFree}
                    onChange={(event) => setHandsFree(event.target.checked)}
                    className="h-3.5 w-3.5 accent-[#0b0b0c]"
                  />
                  {copy.handsFree}
                </label>
              </div>
              <div className="flex items-end gap-2">
                <textarea
                  id="avatar-answer"
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault()
                      void sendAnswer()
                    }
                  }}
                  rows={2}
                  maxLength={4000}
                  placeholder={copy.answerPlaceholder}
                  className="w-full resize-none rounded-xl border border-el-border-light bg-white px-3 py-2 text-[13px] leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-el-black/20"
                />
                <Button
                  type="button"
                  onClick={sendAnswer}
                  disabled={
                    !answer.trim() ||
                    status === 'thinking' ||
                    status === 'starting' ||
                    status === 'evaluating' ||
                    status === 'done'
                  }
                  className="h-10 shrink-0 rounded-xl bg-[#0b0b0c] px-3.5 text-[12px] font-semibold text-white shadow-none hover:bg-el-dark-gray disabled:opacity-50"
                >
                  <Send className="me-1.5 h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                  {copy.send}
                </Button>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  )
}
