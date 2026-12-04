import { z } from 'zod'

const text = (max: number, min = 1) => z.string().trim().min(min).max(max)

export const studioNodeSchema = z
  .object({
    id: text(80),
    kind: z.enum(['input', 'agent', 'tool', 'http', 'note', 'output']),
    title: text(120),
    x: z.number().min(-20_000).max(20_000),
    y: z.number().min(-20_000).max(20_000),
    config: z
      .object({
        prompt: z.string().max(8_000).optional(),
        tools: z.array(text(60)).max(10).optional(),
        toolId: z.string().trim().max(60).optional(),
        toolArgs: z.string().max(8_000).optional(),
        method: z.string().trim().max(10).optional(),
        url: z.string().trim().max(1_000).optional(),
        headers: z.string().max(4_000).optional(),
        requestBody: z.string().max(8_000).optional(),
        body: z.string().max(8_000).optional(),
        color: z.string().trim().max(20).optional(),
        attach: z.boolean().optional(),
        temperature: z.number().min(0).max(2).optional(),
      })
      .strict()
      .default({}),
  })
  .strict()

export const studioEdgeSchema = z
  .object({
    id: text(80),
    from: text(80),
    to: text(80),
  })
  .strict()

export const studioWorkflowSchema = z
  .object({
    id: text(80),
    name: text(120),
    description: z.string().max(500).default(''),
    template: z.string().trim().max(40).default('blank'),
    modelId: text(40),
    nodes: z.array(studioNodeSchema).max(40),
    edges: z.array(studioEdgeSchema).max(60),
    createdAt: z.string().max(40),
    updatedAt: z.string().max(40),
  })
  .strict()

export const studioWorkflowsSaveSchema = z
  .object({
    workflows: z.array(studioWorkflowSchema).max(20),
  })
  .strict()

export const studioNoteSchema = z
  .object({
    id: text(80),
    text: z.string().max(4_000),
    x: z.number().min(-20_000).max(20_000),
    y: z.number().min(-20_000).max(20_000),
    color: z.string().trim().max(20),
  })
  .strict()

export const studioCanvasSchema = z
  .object({
    notes: z.array(studioNoteSchema).max(120),
    links: z.array(studioEdgeSchema).max(240),
  })
  .strict()

export const studioCanvasSaveSchema = z
  .object({
    canvas: studioCanvasSchema,
  })
  .strict()

export const studioModelOverrideSchema = z
  .object({
    provider: z.enum(['gemini', 'openai']).optional(),
    model: z.string().trim().max(120).optional(),
    baseUrl: z.string().trim().max(300).optional(),
    apiKey: z.string().max(400).optional(),
    temperature: z.number().min(0).max(2).optional(),
  })
  .strict()

export const studioRunRequestSchema = z
  .object({
    workflow: studioWorkflowSchema,
    input: text(20_000),
    model: studioModelOverrideSchema.optional(),
  })
  .strict()
