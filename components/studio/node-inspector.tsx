'use client'

import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { StudioNode, StudioToolInfo } from '@/lib/studio/types'

export function NodeInspector({
  node,
  tools,
  onChange,
  onDelete,
}: {
  node: StudioNode | undefined
  tools: StudioToolInfo[]
  onChange: (patch: Partial<StudioNode['config']> & { title?: string }) => void
  onDelete: () => void
}) {
  if (!node) {
    return (
      <div className="rounded-[10px] bg-el-white p-5 shadow-el-card">
        <p className="text-[13px] font-medium text-el-black">Nothing selected</p>
        <p className="mt-1 text-[12px] leading-relaxed text-el-warm-gray">
          Click a node on the canvas to edit its instructions, tools, and connections.
        </p>
      </div>
    )
  }

  const toolIds = node.config.tools ?? []

  const toggleTool = (id: string) => {
    const next = toolIds.includes(id) ? toolIds.filter((item) => item !== id) : [...toolIds, id]
    onChange({ tools: next.slice(0, 6) })
  }

  return (
    <div className="space-y-4 rounded-[10px] bg-el-white p-5 shadow-el-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-el-warm-gray">
            {node.kind} node
          </p>
          <p className="text-[15px] font-medium text-el-black">{node.title}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="text-el-warm-gray hover:text-red-700"
          aria-label="Delete node"
          onClick={onDelete}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="node-title">Title</Label>
        <Input
          id="node-title"
          value={node.title}
          maxLength={120}
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </div>

      {(node.kind === 'input' || node.kind === 'output') && (
        <div className="space-y-1.5">
          <Label htmlFor="node-hint">{node.kind === 'input' ? 'What to paste' : 'Output note'}</Label>
          <Textarea
            id="node-hint"
            rows={3}
            value={node.config.prompt ?? ''}
            maxLength={8000}
            onChange={(event) => onChange({ prompt: event.target.value })}
          />
        </div>
      )}

      {node.kind === 'agent' && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="agent-prompt">System instructions</Label>
            <Textarea
              id="agent-prompt"
              rows={6}
              value={node.config.prompt ?? ''}
              maxLength={8000}
              placeholder="You are a…"
              onChange={(event) => onChange({ prompt: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="agent-temp">Temperature ({node.config.temperature ?? 0.5})</Label>
            <input
              id="agent-temp"
              type="range"
              min={0}
              max={1.2}
              step={0.1}
              value={node.config.temperature ?? 0.5}
              onChange={(event) => onChange({ temperature: Number(event.target.value) })}
              className="w-full accent-el-black"
            />
          </div>
          <div className="space-y-2">
            <Label>Tools ({toolIds.length}/6)</Label>
            <div className="space-y-1.5">
              {tools.map((tool) => (
                <label
                  key={tool.id}
                  className="flex cursor-pointer items-start gap-2 rounded-[6px] px-2 py-1.5 text-[12px] hover:bg-el-near-white"
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 accent-el-black"
                    checked={toolIds.includes(tool.id)}
                    onChange={() => toggleTool(tool.id)}
                  />
                  <span>
                    <span className="font-medium text-el-black">{tool.label}</span>
                    <span className="block text-[11px] leading-snug text-el-warm-gray">
                      {tool.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </>
      )}

      {node.kind === 'tool' && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="tool-id">Tool</Label>
            <select
              id="tool-id"
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-[13px]"
              value={node.config.toolId ?? ''}
              onChange={(event) => onChange({ toolId: event.target.value })}
            >
              <option value="">Select a tool…</option>
              {tools.map((tool) => (
                <option key={tool.id} value={tool.id}>
                  {tool.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tool-args">Arguments (JSON)</Label>
            <Textarea
              id="tool-args"
              rows={4}
              className="font-mono text-[12px]"
              value={node.config.toolArgs ?? ''}
              maxLength={8000}
              placeholder='{"role":"Data Analyst"}'
              onChange={(event) => onChange({ toolArgs: event.target.value })}
            />
          </div>
        </>
      )}

      {node.kind === 'http' && (
        <>
          <div className="grid grid-cols-[104px_1fr] gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="http-method">Method</Label>
              <select
                id="http-method"
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-[13px]"
                value={node.config.method ?? 'GET'}
                onChange={(event) => onChange({ method: event.target.value })}
              >
                {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="http-url">API URL</Label>
              <Input
                id="http-url"
                value={node.config.url ?? ''}
                maxLength={1000}
                placeholder="https://api.example.com/v1/search"
                onChange={(event) => onChange({ url: event.target.value })}
              />
            </div>
          </div>
          <p className="text-[11px] leading-snug text-el-warm-gray">
            Use {'{{input}}'}, {'{{last}}'}, or {'{{results}}'} to pass the run input, the previous
            agent reply, or tool output into the URL, headers, and body. Private/local addresses are
            blocked.
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="http-headers">Headers (JSON)</Label>
            <Textarea
              id="http-headers"
              rows={3}
              className="font-mono text-[12px]"
              value={node.config.headers ?? ''}
              maxLength={4000}
              placeholder='{"Authorization":"Bearer {{results}}"}'
              onChange={(event) => onChange({ headers: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="http-body">Request body</Label>
            <Textarea
              id="http-body"
              rows={4}
              className="font-mono text-[12px]"
              value={node.config.requestBody ?? ''}
              maxLength={8000}
              placeholder='{"query":"{{input}}"}'
              onChange={(event) => onChange({ requestBody: event.target.value })}
            />
          </div>
        </>
      )}

      {node.kind === 'note' && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="note-body">Note body</Label>
            <Textarea
              id="note-body"
              rows={6}
              value={node.config.body ?? ''}
              maxLength={8000}
              onChange={(event) => onChange({ body: event.target.value })}
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-[12px] text-el-dark-gray">
            <input
              type="checkbox"
              className="accent-el-black"
              checked={Boolean(node.config.attach)}
              onChange={(event) => onChange({ attach: event.target.checked })}
            />
            Attach this note to agent context
          </label>
        </>
      )}
    </div>
  )
}
