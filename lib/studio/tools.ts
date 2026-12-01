import { getLaborRightsCategories } from '@/lib/labor-rights-helper'
import type { StudioToolInfo } from './types'

export type JsonSchema = {
  type: 'object'
  properties: Record<string, unknown>
  required?: string[]
  additionalProperties?: boolean
}

export type StudioTool = {
  id: string
  label: string
  description: string
  category: StudioToolInfo['category']
  parameters: JsonSchema
  execute: (args: Record<string, unknown>) => Promise<unknown>
}

const STOPWORDS = new Set([
  'the','and','for','with','that','this','from','have','has','are','was','were','will','would',
  'you','your','our','their','they','them','but','not','all','any','can','could','should','into',
  'about','over','under','more','most','some','such','than','then','there','here','when','what',
  'which','who','whom','how','why','also','been','being','because','between','both','each','few',
  'other','own','same','too','very','just','now','only','out','off','again','further','once',
  'a','an','of','to','in','on','at','by','or','if','as','is','it','its','be','do','does','did',
])

function str(args: Record<string, unknown>, key: string, fallback = '', max = 4000): string {
  const value = args[key]
  if (typeof value !== 'string') return fallback
  return value.slice(0, max)
}

function strList(args: Record<string, unknown>, key: string, max = 40): string[] {
  const value = args[key]
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, max)
  }
  if (typeof value === 'string') {
    return value
      .split(/[,;\n]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, max)
  }
  return []
}

function numberArg(args: Record<string, unknown>, key: string, fallback: number, min: number, max: number) {
  const value = Number(args[key])
  if (!Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value)))
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9+#.\s-]/g, ' ').replace(/\s+/g, ' ').trim()
}

function topKeywords(text: string, limit: number): Array<{ term: string; count: number }> {
  const counts = new Map<string, number>()
  for (const raw of text.toLowerCase().match(/[a-z][a-z0-9+#.-]{2,}/g) ?? []) {
    const term = raw.replace(/[.]+$/, '')
    if (term.length < 3 || STOPWORDS.has(term)) continue
    counts.set(term, (counts.get(term) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([term, count]) => ({ term, count }))
}

const QUESTION_BANK: Record<string, string[]> = {
  behavioral: [
    'Tell me about a time you handled conflicting priorities under a deadline.',
    'Describe a project that failed. What did you own and what changed afterwards?',
    'Walk me through a disagreement with a teammate and how you resolved it.',
    'When did you have to learn something quickly to deliver a result? How did you do it?',
    'Tell me about a moment you improved a process without being asked.',
  ],
  technical: [
    'Explain how you would break down the core problem for a {role} role, step by step.',
    'Describe a technical trade-off you made recently and what you gave up.',
    'How do you test and debug your work before it reaches users?',
    'Walk me through a system or project you designed end to end.',
    'How would you measure success for your first 90 days as a {role}?',
  ],
  screening: [
    'Give me your 90-second background pitch for a {role} role.',
    'Why this role, and why now?',
    'What are you looking for that your current situation does not offer?',
    'What are your salary expectations and how did you arrive at them?',
    'What questions do you have about the team and the work?',
  ],
  salary: [
    'What is your target range for a {role} role, and what is your evidence?',
    'How would you respond if an offer came in 15% below your range?',
    'What non-salary terms matter most to you (learning, flexibility, title)?',
    'How do you keep a negotiation collaborative instead of adversarial?',
  ],
}

const RESOURCES: Record<string, Array<{ title: string; url: string; note: string }>> = {
  interview: [
    { title: 'STAR method walkthrough', url: 'https://www.themuse.com/advice/star-interview-method', note: 'Structure behavioural answers in 90 seconds.' },
    { title: 'Interview practice drills', url: 'https://www.pramp.com/', note: 'Peer mock interviews and technical practice.' },
  ],
  cv: [
    { title: 'Resume writing guide', url: 'https://www.freecodecamp.org/news/how-to-write-a-resume/', note: 'Impact-first bullets and ATS basics.' },
    { title: 'ATS keyword checklist', url: 'https://www.jobscan.co/blog/ats-resume/', note: 'Match the posting language without keyword stuffing.' },
  ],
  salary: [
    { title: 'Levels.fyi compensation data', url: 'https://www.levels.fyi/', note: 'Benchmark ranges by role and seniority.' },
    { title: 'Glassdoor salaries', url: 'https://www.glassdoor.com/Salaries/index.htm', note: 'Local market comparison.' },
  ],
  law: [
    { title: 'Lebanese Labour Law reference', url: 'https://www.labor.gov.lb/', note: 'Official ministry source used by Muwaazaf.' },
  ],
  learning: [
    { title: 'roadmap.sh learning paths', url: 'https://roadmap.sh/', note: 'Role-based skill maps.' },
    { title: 'freeCodeCamp curriculum', url: 'https://www.freecodecamp.org/learn/', note: 'Hands-on practice with certificates.' },
    { title: 'Coursera catalog', url: 'https://www.coursera.org/', note: 'Structured courses with graded assignments.' },
  ],
  general: [
    { title: 'Muwaazaf interview prep', url: '/interview-prep', note: 'In-product curriculum and drills.' },
    { title: 'Muwaazaf labour rights', url: '/rights', note: 'Rights, termination, and NSSF guidance.' },
  ],
}

const TOOL_LIST: StudioTool[] = [
  {
    id: 'labor_law_search',
    label: 'Labour law search',
    description:
      'Search the Lebanese labour-law knowledge base for rules about hours, wages, leave, protections, termination, or disputes.',
    category: 'law',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Topic to look up, e.g. "overtime pay" or "end of service".' },
        category: {
          type: 'string',
          description: 'Optional category id: hours, wages, leave, protections, severance, disputes.',
        },
      },
      additionalProperties: false,
    },
    async execute(args) {
      const query = normalize(str(args, 'query', '', 200))
      const category = normalize(str(args, 'category', '', 40))
      const data = (await getLaborRightsCategories()) as {
        categories?: Array<Record<string, unknown>>
      }

      const categories = Array.isArray(data.categories) ? data.categories : []
      const scored = categories
        .map((item) => {
          const id = String(item.id ?? '')
          const haystack = normalize(JSON.stringify(item)).slice(0, 20_000)
          let score = 0
          if (category && normalize(id).includes(category)) score += 5
          if (query) {
            for (const term of query.split(' ')) {
              if (term.length > 2 && haystack.includes(term)) score += 1
            }
          }
          return { item, id, score }
        })
        .sort((a, b) => b.score - a.score)

      const matches = scored.filter((entry) => entry.score > 0).length
        ? scored.filter((entry) => entry.score > 0)
        : scored

      return {
        query: str(args, 'query', '', 200) || category || 'all categories',
        matches,
        categories: matches.slice(0, 3).map(({ item }) => ({
          id: item.id,
          title_en: item.title_en,
          title_ar: item.title_ar,
          summary_en: item.summary_en,
          details: Array.isArray(item.details)
            ? (item.details as Array<Record<string, unknown>>)
                .slice(0, 3)
                .map((detail) => ({
                  article: detail.article,
                  text_en: detail.text_en,
                }))
            : [],
        })),
      }
    },
  },
  {
    id: 'skill_match',
    label: 'Skill match scorer',
    description:
      'Compare candidate skills against required skills and return a match score, matched skills, and gaps.',
    category: 'career',
    parameters: {
      type: 'object',
      properties: {
        candidate_skills: { type: 'array', items: { type: 'string' }, description: 'Skills the candidate has.' },
        required_skills: { type: 'array', items: { type: 'string' }, description: 'Skills the role requires.' },
      },
      required: ['candidate_skills', 'required_skills'],
      additionalProperties: false,
    },
    async execute(args) {
      const candidate = strList(args, 'candidate_skills').map((item) => normalize(item))
      const required = strList(args, 'required_skills').map((item) => normalize(item))
      const matched = required.filter((skill) =>
        candidate.some((have) => have.includes(skill) || skill.includes(have))
      )
      const missing = required.filter((skill) => !matched.includes(skill))
      const score = required.length ? Math.round((matched.length / required.length) * 100) : 0
      return { score, matched, missing, candidateCount: candidate.length, requiredCount: required.length }
    },
  },
  {
    id: 'keyword_scan',
    label: 'Keyword scan',
    description:
      'Extract the most frequent meaningful keywords from a CV, posting, or answer, useful for ATS coverage checks.',
    category: 'career',
    parameters: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Text to scan.' },
        limit: { type: 'number', description: 'How many keywords to return (1-25).' },
      },
      required: ['text'],
      additionalProperties: false,
    },
    async execute(args) {
      const text = str(args, 'text', '', 20_000)
      const limit = numberArg(args, 'limit', 12, 1, 25)
      return {
        topKeywords: topKeywords(text, limit),
        words: text.trim() ? text.trim().split(/\s+/).length : 0,
      }
    },
  },
  {
    id: 'interview_questions',
    label: 'Interview question bank',
    description:
      'Generate role-specific interview questions for a focus area (behavioural, technical, screening, salary).',
    category: 'interview',
    parameters: {
      type: 'object',
      properties: {
        role: { type: 'string', description: 'Target role, e.g. "Junior Data Analyst".' },
        focus: {
          type: 'string',
          enum: ['behavioral', 'technical', 'screening', 'salary'],
          description: 'Question focus.',
        },
        count: { type: 'number', description: 'Number of questions (1-8).' },
      },
      required: ['role'],
      additionalProperties: false,
    },
    async execute(args) {
      const role = str(args, 'role', 'the target role', 120)
      const focus = normalize(str(args, 'focus', 'behavioral', 20))
      const count = numberArg(args, 'count', 5, 1, 8)
      const bank = QUESTION_BANK[focus] ?? QUESTION_BANK.behavioral
      const questions = bank.slice(0, count).map((question) => question.replace(/\{role\}/g, role))
      return { role, focus: QUESTION_BANK[focus] ? focus : 'behavioral', questions }
    },
  },
  {
    id: 'learning_plan',
    label: 'Learning plan builder',
    description:
      'Turn a skill goal into a week-by-week plan with a drill, deliverable, and checkpoint for every week.',
    category: 'learning',
    parameters: {
      type: 'object',
      properties: {
        skill: { type: 'string', description: 'Skill to learn.' },
        level: {
          type: 'string',
          enum: ['beginner', 'intermediate', 'advanced'],
          description: 'Starting level.',
        },
        weeks: { type: 'number', description: 'Plan length in weeks (1-12).' },
        minutes_per_day: { type: 'number', description: 'Daily study minutes (15-240).' },
      },
      required: ['skill'],
      additionalProperties: false,
    },
    async execute(args) {
      const skill = str(args, 'skill', 'the target skill', 120)
      const level = normalize(str(args, 'level', 'beginner', 20))
      const weeks = numberArg(args, 'weeks', 6, 1, 12)
      const minutes = numberArg(args, 'minutes_per_day', 45, 15, 240)
      const phases = ['Foundations', 'Guided practice', 'Applied project', 'Review & assessment']
      const perPhase = Math.max(1, Math.ceil(weeks / phases.length))

      const plan = Array.from({ length: weeks }, (_, index) => {
        const week = index + 1
        const phase = phases[Math.min(phases.length - 1, Math.floor(index / perPhase))]
        return {
          week,
          phase,
          focus: `${skill}: ${phase.toLowerCase()} — week ${week}`,
          drill: `${minutes} min/day of deliberate practice on week-${week} ${skill} exercises`,
          deliverable:
            week % 3 === 0
              ? `Ship a small ${skill} artefact and review it against the checklist`
              : `Complete the week-${week} exercise set and write 3 takeaways`,
          checkpoint: week === weeks ? 'Assess against the goal and plan the next milestone' : `Self-check week ${week} outcomes`,
        }
      })

      return { skill, level: ['beginner', 'intermediate', 'advanced'].includes(level) ? level : 'beginner', weeks, minutesPerDay: minutes, plan }
    },
  },
  {
    id: 'resource_recommend',
    label: 'Resource recommender',
    description:
      'Recommend curated learning resources for interview, CV, salary, labour law, or learning topics.',
    category: 'learning',
    parameters: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          enum: ['interview', 'cv', 'salary', 'law', 'learning', 'general'],
          description: 'Resource topic.',
        },
      },
      required: ['topic'],
      additionalProperties: false,
    },
    async execute(args) {
      const topic = normalize(str(args, 'topic', 'general', 20))
      const key = RESOURCES[topic] ? topic : 'general'
      return { topic: key, resources: RESOURCES[key] }
    },
  },
  {
    id: 'job_posting_check',
    label: 'Posting quality check',
    description:
      'Check a job posting for requirement coverage and completeness (salary, location, responsibilities, requirements).',
    category: 'career',
    parameters: {
      type: 'object',
      properties: {
        posting: { type: 'string', description: 'Full job posting text.' },
        criteria: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional criteria keywords to verify.',
        },
      },
      required: ['posting'],
      additionalProperties: false,
    },
    async execute(args) {
      const posting = str(args, 'posting', '', 20_000)
      const haystack = normalize(posting)
      const criteria = strList(args, 'criteria', 15).length
        ? strList(args, 'criteria', 15)
        : ['experience', 'communication', 'portfolio', 'degree', 'location']

      const coverage = criteria.map((criterion) => ({
        criterion,
        covered: haystack.includes(normalize(criterion)),
      }))

      return {
        words: posting.trim() ? posting.trim().split(/\s+/).length : 0,
        coverage,
        missing: coverage.filter((entry) => !entry.covered).map((entry) => entry.criterion),
        sections: {
          salary: /salary|compensation|usd|lbp|\$|€/.test(haystack),
          location: /location|remote|hybrid|on-?site|beirut|lebanon/.test(haystack),
          responsibilities: /responsibilit|duties|you will/.test(haystack),
          requirements: /requirement|qualification|must have|experience/.test(haystack),
        },
      }
    },
  },
]

export const TOOLS: Record<string, StudioTool> = Object.fromEntries(
  TOOL_LIST.map((tool) => [tool.id, tool])
)

export function studioToolsInfo(): StudioToolInfo[] {
  return TOOL_LIST.map(({ id, label, description, category }) => ({
    id,
    label,
    description,
    category,
  }))
}

export async function runTool(
  id: string,
  args: Record<string, unknown>
): Promise<{ ok: true; result: unknown } | { ok: false; error: string }> {
  const tool = TOOLS[id]
  if (!tool) return { ok: false, error: `Unknown tool "${id}".` }
  try {
    const result = await Promise.race([
      tool.execute(args),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Tool timed out after 20s.')), 20_000)
      ),
    ])
    return { ok: true, result }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Tool failed.' }
  }
}
