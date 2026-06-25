'use client'

import { useState } from 'react'

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

function generateULID(): string {
  let t = Date.now()
  let timeStr = ''
  for (let i = 9; i >= 0; i--) {
    timeStr = CROCKFORD[t % 32] + timeStr
    t = Math.floor(t / 32)
  }
  let randStr = ''
  for (let i = 0; i < 16; i++) {
    randStr += CROCKFORD[Math.floor(Math.random() * 32)]
  }
  return timeStr + randStr
}

const DEFAULT_ALLOWANCES = ['read', 'add', 'remove', 'update']

export default function PermissionsGenerator() {
  const [module, setModule] = useState('')
  const [area, setArea] = useState('')
  const [selected, setSelected] = useState<string[]>([...DEFAULT_ALLOWANCES])
  const [extra, setExtra] = useState<string[]>([])
  const [customInput, setCustomInput] = useState('')
  const [output, setOutput] = useState('')
  const [copied, setCopied] = useState(false)

  const allAllowances = [...DEFAULT_ALLOWANCES, ...extra]

  function toggle(allowance: string) {
    setSelected(prev =>
      prev.includes(allowance) ? prev.filter(a => a !== allowance) : [...prev, allowance]
    )
  }

  function addCustom() {
    const val = customInput.trim().toLowerCase()
    if (val && !allAllowances.includes(val)) {
      setExtra(prev => [...prev, val])
      setSelected(prev => [...prev, val])
    }
    setCustomInput('')
  }

  function removeExtra(allowance: string) {
    setExtra(prev => prev.filter(a => a !== allowance))
    setSelected(prev => prev.filter(a => a !== allowance))
  }

  function generate() {
    const mod = module.trim()
    const ar = area.trim()
    if (!mod || !ar || selected.length === 0) return

    const ordered = allAllowances.filter(a => selected.includes(a))
    const blocks = ordered.map(allowance => {
      const code = `${mod}:${ar}:${allowance}`
      const recordId = generateULID()
      return `IF NOT EXISTS (SELECT 1 FROM accessControl.Permissions WHERE Code = ''${code}'')
INSERT INTO accessControl.Permissions (Code, Module, Area, Allowance, RecordId, Height, CreatedAt, CreatedBy, IsDeleted,IsActive)
VALUES (''${code}'', ''${mod}'', ''${ar}'', ''${allowance}'', ''${recordId}'', 0, GETDATE(), -1,0,1);`
    })

    setOutput(
      `migrationBuilder.Sql(@"EXEC('\n${blocks.join('\n')}\n             ')");`
    )
  }

  async function copyToClipboard() {
    if (!output) return
    await navigator.clipboard.writeText(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const canGenerate = module.trim() && area.trim() && selected.length > 0

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-mono p-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Permissions Generator</h1>
          <p className="text-zinc-400 text-sm mt-1">Generate EF migration SQL for accessControl.Permissions</p>
        </div>

        <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Module</label>
              <input
                type="text"
                value={module}
                onChange={e => setModule(e.target.value)}
                placeholder="e.g. order"
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Area</label>
              <input
                type="text"
                value={area}
                onChange={e => setArea(e.target.value)}
                placeholder="e.g. returnorder"
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
              />
            </div>
          </div>

          {(module.trim() || area.trim()) && (
            <div className="text-xs text-zinc-500 -mt-2">
              Code preview: <span className="text-zinc-300">{module.trim() || '<module>'}:{area.trim() || '<area>'}:&#123;allowance&#125;</span>
            </div>
          )}

          <div className="space-y-3">
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Allowances</label>
            <div className="flex flex-wrap gap-2">
              {allAllowances.map(allowance => {
                const isChecked = selected.includes(allowance)
                const isExtra = extra.includes(allowance)
                return (
                  <div key={allowance} className="flex items-center gap-1">
                    <button
                      onClick={() => toggle(allowance)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                        isChecked
                          ? 'bg-indigo-600 border-indigo-500 text-white'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600'
                      }`}
                    >
                      {allowance}
                    </button>
                    {isExtra && (
                      <button
                        onClick={() => removeExtra(allowance)}
                        className="text-zinc-600 hover:text-zinc-400 text-xs"
                        title="Remove"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={customInput}
                onChange={e => setCustomInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addCustom()}
                placeholder="Custom allowance..."
                className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
              />
              <button
                onClick={addCustom}
                className="px-3 py-1.5 rounded-lg text-sm bg-zinc-800 border border-zinc-700 text-zinc-300 hover:border-zinc-600 transition-all"
              >
                Add
              </button>
            </div>
          </div>

          <button
            onClick={generate}
            disabled={!canGenerate}
            className="w-full py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed text-white transition-all"
          >
            Generate SQL
          </button>
        </div>

        {output && (
          <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Output</label>
              <button
                onClick={copyToClipboard}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                  copied
                    ? 'bg-green-900 border-green-700 text-green-300'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                {copied ? '✓ Copied!' : 'Copy to clipboard'}
              </button>
            </div>
            <textarea
              readOnly
              value={output}
              rows={output.split('\n').length + 1}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-xs text-zinc-300 resize-none focus:outline-none font-mono leading-relaxed"
            />
          </div>
        )}
      </div>
    </div>
  )
}
