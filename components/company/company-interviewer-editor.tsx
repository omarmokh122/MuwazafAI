'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  Bot,
  CircleDot,
  FileText,
  Flag,
  Globe,
  Loader2,
  Play,
  Plus,
  Save,
  Wrench,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { WorkflowCanvas, CanvasLegend } from '@/components/studio/workflow-canvas'
import { NodeInspector } from '@/components/studio/node-inspector'
import { RunPanel } from '@/components/studio/run-panel'
import type { CompanyInterviewer } from '@/lib/company-interviewer/types'
import { loadCatalog, type StudioCatalog } from '@/lib/studio/client'
import type { StudioEdge, StudioNode, StudioNodeKind, StudioWorkflow } from '@/lib/studio/types'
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

export function CompanyInterviewerEditor({
  interviewer,
  companyName,
}: {
  interviewer: CompanyInterviewer
  companyName: string
}) {
  const [workflow, setWorkflow] = useState<StudioWorkflow>(interviewer.workflow)
  const [name, setName] = useState(interviewer.name)
  const [tagline, setTagline] = useState(interviewer.tagline ?? '')
  const [catalog, setCatalog] = useState<StudioCatalog | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [runOpen, setRunOpen] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    loadCatalog()
      .then((next) => {
        if (!cancelled) setCatalog(next)
      })
      .catch(() => {
        if (!cancelled) setError('Could not load the model catalog.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const selectedNode = useMemo(
    () => workflow.nodes.find((node) => node.id === selectedNodeId),
    [workflow, selectedNodeId]
  )

  const patchWorkflow = useCallback((updater: (current: StudioWorkflow) => StudioWorkflow) => {
    setWorkflow((current) => ({ ...updater(current), updatedAt: new Date().toISOString() }))
    setDirty(true)
    setSaveState('idle')
  }, [])

  const addNode = (kind: StudioNodeKind) => {
    if (workflow.nodes.length >= 40) {
      setError('This workflow already has 40 nodes. Remove one before adding another.')
      return
    }
    const count = workflow.nodes.length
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
    patchWorkflow((current) => ({ ...current, nodes: [...current.nodes, node] }))
    setSelectedNodeId(node.id)
  }

  const moveNode = (id: string, x: number, y: number) => {
    patchWorkflow((current) => ({
      ...current,
      nodes: current.nodes.map((node) => (node.id === id ? { ...node, x, y } : node)),
    }))
  }

  const connect = (from: string, to: string) => {
    patchWorkflow((current) => {
      const exists = current.edges.some((edge) => edge.from === from && edge.to === to)
      if (exists || from === to || current.edges.length >= 60) return current
      const edge: StudioEdge = { id: newId('edge'), from, to }
      return { ...current, edges: [...current.edges, edge] }
    })
  }

  const removeEdge = (id: string) => {
    patchWorkflow((current) => ({
      ...current,
      edges: current.edges.filter((edge) => edge.id !== id),
    }))
  }

  const removeNode = () => {
    if (!selectedNodeId) return
    patchWorkflow((current) => ({
      ...current,
      nodes: current.nodes.filter((node) => node.id !== selectedNodeId),
      edges: current.edges.filter(
        (edge) => edge.from !== selectedNodeId && edge.to !== selectedNodeId
      ),
    }))
    setSelectedNodeId(null)
  }

  const save = async () => {
    setSaveState('saving')
    setError('')
    try {
      const response = await fetch('/api/company/interviewer', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, tagline, workflow }),
      })
      const data = (await response.json().catch(() => ({}))) as {
        interviewer?: CompanyInterviewer
        error?: string
      }
      if (!response.ok || !data.interviewer) {
        setSaveState('error')
        setError(data.error || 'Could not save the interviewer.')
        return
      }
      setWorkflow(data.interviewer.workflow)
      setName(data.interviewer.name)
      setTagline(data.interviewer.tagline ?? '')
      setDirty(false)
      setSaveState('saved')
    } catch {
      setSaveState('error')
      setError('Could not save the interviewer.')
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/company"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-el-warm-gray hover:text-el-black"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {companyName} workspace
          </Link>
          <h1 className="mt-1 text-[22px] font-medium tracking-tight text-el-black">
            Interviewer studio
          </h1>
          <p className="text-[13px] text-el-warm-gray">
            Edit the workflow that interviews candidates for your roles, then test it before
            publishing.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide',
              interviewer.enabled
                ? 'bg-[#e9f6ef] text-[#1d6b45]'
                : 'bg-[#fdf1e4] text-[#8a4b0f]'
            )}
          >
            {interviewer.enabled ? 'Live' : 'Paused by platform'}
          </span>
          <Button
            onClick={save}
            disabled={!dirty || saveState === 'saving'}
            className="rounded-[6px] bg-el-black text-white hover:bg-el-dark-gray"
          >
            {saveState === 'saving' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saveState === 'saving' ? 'Saving…' : dirty ? 'Save interviewer' : 'Saved'}
          </Button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="rounded-[8px] bg-[#fdecec] px-4 py-3 text-[13px] text-[#8f1d1d]">
          {error}
        </p>
      ) : null}

      {!interviewer.enabled ? (
        <p className="rounded-[8px] bg-[#fdf1e4] px-4 py-3 text-[12.5px] text-[#8a4b0f]">
          The platform has paused live interviews for this workspace. You can still edit and test
          the workflow; candidates will use the general interviewer until it is resumed.
        </p>
      ) : null}

      <div className="flex flex-wrap items-end gap-3 rounded-[10px] bg-el-white px-4 py-3 shadow-el-card">
        <div className="space-y-1.5">
          <Label htmlFor="interviewer-name">Interviewer name</Label>
          <Input
            id="interviewer-name"
            className="h-9 w-[220px] text-[13px]"
            value={name}
            maxLength={80}
            onChange={(event) => {
              setName(event.target.value)
              setDirty(true)
              setSaveState('idle')
            }}
          />
        </div>
        <div className="min-w-[220px] flex-1 space-y-1.5">
          <Label htmlFor="interviewer-tagline">Tagline</Label>
          <Input
            id="interviewer-tagline"
            className="h-9 text-[13px]"
            value={tagline}
            maxLength={160}
            placeholder="Shown on the candidate interview screen"
            onChange={(event) => {
              setTagline(event.target.value)
              setDirty(true)
              setSaveState('idle')
            }}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="interviewer-model">Default model</Label>
          <select
            id="interviewer-model"
            className="h-9 rounded-md border border-input bg-background px-2 text-[13px]"
            value={workflow.modelId}
            onChange={(event) => {
              const modelId = event.target.value
              patchWorkflow((current) => ({ ...current, modelId }))
            }}
          >
            {(catalog?.presets ?? [])
              .filter((preset) => preset.provider === 'gemini')
              .map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
          </select>
        </div>
        <Button
          variant="outline"
          className="h-9 rounded-[6px]"
          onClick={() => setRunOpen((open) => !open)}
        >
          <Play className="h-4 w-4" />
          {runOpen ? 'Hide test run' : 'Test run'}
        </Button>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row">
        <aside
          className="flex shrink-0 flex-row gap-1.5 lg:w-36 lg:flex-col"
          aria-label="Node palette"
        >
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
              nodes={workflow.nodes}
              edges={workflow.edges}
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
              patchWorkflow((current) => ({
                ...current,
                nodes: current.nodes.map((node) =>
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
          <div className="mt-3 rounded-[10px] bg-el-white p-4 text-[11.5px] leading-relaxed text-el-warm-gray shadow-el-card">
            <p className="font-medium text-el-black">How the live interview works</p>
            <p className="mt-1">
              The agent node with instructions is the interviewer persona. Attached notes are read
              as your company playbook. API and tool nodes are exercised in Test run; live voice
              interviews use the agent prompt and playbook.
            </p>
            <p className="mt-2">
              Workflow: <span className="font-medium text-el-dark-gray">{workflow.name}</span>
            </p>
          </div>
        </aside>
      </div>

      {runOpen && catalog ? (
        <RunPanel
          workflow={workflow}
          catalog={catalog}
          endpoint="/api/company/interviewer/run"
          historyHref={null}
          description="Runs the workflow on the right with your current edits."
          note="Test runs are not saved to Studio history. Save the interviewer to publish these changes."
        />
      ) : null}
    </div>
  )
}
