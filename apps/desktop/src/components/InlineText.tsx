import { useState } from 'react'

export default function InlineText({
  value,
  onSave,
}: {
  value: string
  onSave: (v: string) => void | Promise<void>
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  if (editing) {
    return (
      <input
        className="border rounded px-1 py-0.5 text-sm flex-1 min-w-0"
        value={draft}
        autoFocus
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          setEditing(false)
          if (draft.trim() && draft !== value) void onSave(draft.trim())
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            setEditing(false)
            if (draft.trim() && draft !== value) void onSave(draft.trim())
          }
          if (e.key === 'Escape') {
            setDraft(value)
            setEditing(false)
          }
        }}
      />
    )
  }

  return (
    <span
      className="cursor-text hover:underline flex-1 truncate"
      onClick={() => {
        setDraft(value)
        setEditing(true)
      }}
    >
      {value}
    </span>
  )
}
