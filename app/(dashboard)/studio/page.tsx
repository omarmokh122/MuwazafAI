'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bot,
  CircleDot,
  FileText,
  Flag,
  Globe,
  Loader2,
  Play,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { StudioNav } from '@/components/studio/studio-nav'
import { WorkflowCanvas, CanvasLegend } from '@/components/studio/workflow-canvas'
import { NodeInspector } from '@/components/studio/node-inspector'
import { RunPanel } from '@/components/studio/run-panel'
import { createTemplate, STUDIO_TEMPLATES, type StudioTemplateKind } from '@/lib/studio/templates'
import type { StudioEdge, StudioNode, StudioNodeKind, StudioWorkflow } from '@/lib/studio/types'
import {
  loadCatalog,
  loadWorkflows,
  saveWorkflows,
  type StudioCatalog,
} from '@/lib/studio/client'
import { cn } from '@/lib/utils'

const PALETTE: Array<{ kind: StudioNodeKind; label: string; icon: typeof Bot }> = [
  { kind: 'input', label: 'Input', icon: CircleDot },
  { kind: 'agent', label: 'Agent', icon: Bot },
  { kind: 'tool', label: 'Tool', icon: Wrench },
  { kind: 'http', label: 'API', icon: Globe },
  { kind: 'note', label: 'Note', icon: FileText },
  { kind: 'output', label: 'Output', icon: Flag },
]

function newId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`
}

export default function StudioPage() {
  const [catalog, setCatalog] = useState<StudioCatalog | null>(null)
  const [workflows, setWorkflows] = useState<StudioWorkflow[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [runOpen, setRunOpen] = useState(false)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const hydrated = useRef(false)
  const skipSave = useRef(true)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([loadCatalog(), loadWorkflows()])
      .then(([nextCatalog, nextWorkflows]) => {
        if (cancelled) return
        setCatalog(nextCatalog)
        setWorkflows(nextWorkflows)
        setActiveId(nextWorkflows[0]?.id ?? null)
        setGalleryOpen(nextWorkflows.length === 0)
        hydrated.current = true
      })
      .catch((caught) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : 'Could not load the studio.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!hydrated.current) return
    if (skipSave.current) {
      skipSave.current = false
      return
    }
    if (saveTimer.current) clearTimeout(saveTimer.current)
    setSaveState('saving')
    saveTimer.current = setTimeout(() => {
      const payload = workflows.map((workflow) => ({
        ...workflow,
        name: workflow.name.trim() || 'Untitled workflow',
        nodes: workflow.nodes.map((node) => ({
          ...node,
          title: node.title.trim() || 'Untitled node',
        })),
      }))
      saveWorkflows(payload)
        .then(() => setSaveState('saved'))
        .catch(() => setSaveState('error'))
    }, 700)
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [workflows])

  const active = useMemo(
    () => workflows.find((workflow) => workflow.id === activeId) ?? null,
    [workflows, activeId]
  )
  const selectedNode = useMemo(
    () => active?.nodes.find((node) => node.id === selectedNodeId),
    [active, selectedNodeId]
  )

  const patchActive = useCallback(
    (updater: (workflow: StudioWorkflow) => StudioWorkflow) => {
      if (!activeId) return
      setWorkflows((previous) =>
        previous.map((workflow) =>
          workflow.id === activeId ? { ...updater(workflow), updatedAt: new Date().toISOString() } : workflow
        )
      )
    },
    [activeId]
  )

  const createFromTemplate = (kind: StudioTemplateKind) => {
    const workflow = createTemplate(kind)
    setWorkflows((previous) => [workflow, ...previous].slice(0, 20))
    setActiveId(workflow.id)
    setSelectedNodeId(null)
    setGalleryOpen(false)
    setRunOpen(false)
  }

  const addNode = (kind: StudioNodeKind) => {
    const count = active?.nodes.length ?? 0
    if (count >= 40) {
      setError('This workflow already has 40 nodes. Remove one before adding another.')
      return
    }
    const node: StudioNode = {
      id: newId(kind),
      kind,
      title: PALETTE.find((item) => item.kind === kind)?.label ?? 'Node',
      x: 40 + (count % 4) * 40,
      y: 340 + Math.floor(count / 4) * 30,
      config:
        kind === 'agent'
          ? { tools: [], temperature: 0.5 }
          : kind === 'http'
            ? { method: 'GET' }
            : {},
    }
    patchActive((workflow) => ({ ...workflow, nodes: [...workflow.nodes, node] }))
    setSelectedNodeId(node.id)
  }

  const moveNode = (id: string, x: number, y: number) => {
    patchActive((workflow) => ({
      ...workflow,
      nodes: workflow.nodes.map((node) => (node.id === id ? { ...node, x, y } : node)),
    }))
  }

  const connect = (from: string, to: string) => {
    patchActive((workflow) => {
      const exists = workflow.edges.some((edge) => edge.from === from && edge.to === to)
      if (exists || from === to || workflow.edges.length >= 60) return workflow
      const edge: StudioEdge = { id: newId('edge'), from, to }
      return { ...workflow, edges: [...workflow.edges, edge] }
    })
  }

  const removeEdge = (id: string) => {
    patchActive((workflow) => ({ ...workflow, edges: workflow.edges.filter((edge) => edge.id !== id) }))
  }

  const removeNode = () => {
    if (!selectedNodeId) return
    patchActive((workflow) => ({
      ...workflow,
      nodes: workflow.nodes.filter((node) => node.id !== selectedNodeId),
      edges: workflow.edges.filter(
        (edge) => edge.from !== selectedNodeId && edge.to !== selectedNodeId
      ),
    }))
    setSelectedNodeId(null)
  }

  const deleteWorkflow = () => {
    if (!active) return
    if (!window.confirm(`Delete "${active.name}"? This removes its canvas only, not run history.`)) {
      return
    }
    const remaining = workflows.filter((workflow) => workflow.id !== active.id)
    setWorkflows(remaining)
    setActiveId(remaining[0]?.id ?? null)
    setSelectedNodeId(null)
    setRunOpen(false)
    if (!remaining.length) setGalleryOpen(true)
  }

  const saveLabel =
    saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'All changes saved' : saveState === 'error' ? 'Save failed' : ''

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-[13px] text-el-warm-gray">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading agent studio…
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-medium tracking-tight text-el-black">Agent Studio</h1>
          <p className="text-[13px] text-el-warm-gray">
            Build agentic workflows with tools, notes, and any model — hosted or local Qwen.
          </p>
        </div>
        <StudioNav />
      </div>

      {error && (
        <p role="alert" className="rounded-[8px] bg-[#fdecec] px-4 py-3 text-[13px] text-[#8f1d1d]">
          {error}
        </p>
      )}

      {(galleryOpen || !active) && (
        <section aria-label="Start from a template" className="rounded-[10px] bg-el-white p-5 shadow-el-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[15px] font-medium text-el-black">Start from a template</p>
              <p className="text-[12px] text-el-warm-gray">
                Each template ships with a prompt chain, tools, and coaching notes you can edit.
              </p>
            </div>
            {workflows.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setGalleryOpen(false)}>
                Close
              </Button>
            )}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {STUDIO_TEMPLATES.map((template) => (
              <button
                key={template.kind}
                type="button"
                onClick={() => createFromTemplate(template.kind)}
                className="rounded-[10px] border border-el-border-light bg-el-near-white p-4 text-left transition-colors hover:border-el-black hover:bg-el-white"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wide text-el-warm-gray">
                  {template.tagline}
                </span>
                <span className="mt-1 block text-[14px] font-medium text-el-black">{template.name}</span>
                <span className="mt-1 block text-[12px] leading-relaxed text-el-dark-gray">
                  {template.description}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {active && (
        <>
          <div className="flex flex-wrap items-center gap-2 rounded-[10px] bg-el-white px-4 py-3 shadow-el-card">
            <select
              aria-label="Active workflow"
              className="h-9 rounded-md border border-input bg-background px-2 text-[13px]"
              value={active.id}
              onChange={(event) => {
                const value = event.target.value
                if (value === '__new') {
                  setGalleryOpen(true)
                  return
                }
                setActiveId(value)
                setSelectedNodeId(null)
                setRunOpen(false)
              }}
            >
              {workflows.map((workflow) => (
                <option key={workflow.id} value={workflow.id}>
                  {workflow.name}
                </option>
              ))}
              <option value="__new">+ New workflow…</option>
            </select>

            <Input
              aria-label="Workflow name"
              className="h-9 max-w-[240px] text-[13px]"
              value={active.name}
              maxLength={120}
              onChange={(event) => {
                const name = event.target.value
                patchActive((workflow) => ({ ...workflow, name }))
              }}
              onBlur={() => {
                patchActive((workflow) => ({
                  ...workflow,
                  name: workflow.name.trim() || 'Untitled workflow',
                }))
              }}
            />

            <select
              aria-label="Default model"
              className="h-9 rounded-md border border-input bg-background px-2 text-[13px]"
              value={active.modelId}
              onChange={(event) => {
                const modelId = event.target.value
                patchActive((workflow) => ({ ...workflow, modelId }))
              }}
            >
              {(catalog?.presets ?? []).map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>

            <span
              className={cn(
                'text-[11px]',
                saveState === 'error' ? 'text-[#8f1d1d]' : 'text-el-warm-gray'
              )}
            >
              {saveLabel}
            </span>

            <div className="ml-auto flex items-center gap-2">
              <Button
                className="rounded-[6px] bg-el-black text-white hover:bg-el-dark-gray"
                onClick={() => setRunOpen((open) => !open)}
              >
                <Play className="h-4 w-4" />
                {runOpen ? 'Hide test run' : 'Test run'}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Delete workflow"
                className="text-el-warm-gray hover:text-red-700"
                onClick={deleteWorkflow}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-4 lg:flex-row">
            <aside className="flex shrink-0 flex-row gap-1.5 lg:w-36 lg:flex-col" aria-label="Node palette">
              {PALETTE.map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => addNode(item.kind)}
                  className="flex flex-1 items-center gap-2 rounded-[6px] bg-el-white px-2.5 py-2 text-[12px] font-medium text-el-dark-gray shadow-el-inset-edge transition-colors hover:bg-el-near-white hover:text-el-black lg:flex-none"
                >
                  <item.icon className="h-4 w-4" />
                  <Plus className="ml-auto h-3 w-3 opacity-40" />
                  {item.label}
                </button>
              ))}
            </aside>

            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="overflow-hidden rounded-[10px] shadow-el-card" style={{ height: 520 }}>
                <WorkflowCanvas
                  nodes={active.nodes}
                  edges={active.edges}
                  selectedId={selectedNodeId}
                  onSelect={setSelectedNodeId}
                  onMove={moveNode}
                  onConnect={connect}
                  onDeleteEdge={removeEdge}
                />
              </div>
              <CanvasLegend />
            </div>

            <aside className="w-full shrink-0 lg:w-80" aria-label="Node inspector">
              <NodeInspector
                node={selectedNode}
                tools={catalog?.tools ?? []}
                onChange={(patch) => {
                  if (!selectedNodeId) return
                  const { title, ...configPatch } = patch
                  patchActive((workflow) => ({
                    ...workflow,
                    nodes: workflow.nodes.map((node) =>
                      node.id === selectedNodeId
                        ? {
                            ...node,
                            title: title ?? node.title,
                            config: { ...node.config, ...configPatch },
                          }
                        : node
                    ),
                  }))
                }}
                onDelete={removeNode}
              />
            </aside>
          </div>

          {runOpen && catalog && (
            <RunPanel workflow={active} catalog={catalog} />
          )}
        </>
      )}
    </div>
  )
}
