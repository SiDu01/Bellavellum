import { useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'

/** Material Symbols ligature, e.g. "delete". Decorative: give the parent button an aria-label. */
export function Icon({ name }: { name: string }) {
  return (
    <span className="icon" aria-hidden="true">
      {name}
    </span>
  )
}

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  unit: string
  /** Replaces the rounded value + unit. */
  display?: string
  onChange: (value: number) => void
}

export function Slider({ label, value, min, max, unit, display, onChange }: SliderProps) {
  return (
    <label className="prop">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        // Drives the filled part of the track in styles.css.
        style={{ '--fill': `${max > min ? ((value - min) / (max - min)) * 100 : 0}%` } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <output>{display ?? `${Math.round(value)}${unit}`}</output>
    </label>
  )
}

interface NumberFieldProps {
  label: string
  value: number
  min?: number
  step: number
  onChange: (value: number) => void
}

export function NumberField({ label, value, min, step, onChange }: NumberFieldProps) {
  // While typing, the field may hold "" or a prefix below min ("1" of "10"); blur shows the last valid value.
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label className="prop">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        step={step}
        value={draft ?? Math.round(value * 100) / 100}
        onChange={(e) => {
          setDraft(e.target.value)
          const v = Number(e.target.value)
          if (e.target.value !== '' && Number.isFinite(v) && (min === undefined || v >= min)) onChange(v)
        }}
        onBlur={() => setDraft(null)}
      />
    </label>
  )
}

interface ModeItem {
  label: string
  icon: string
  on: boolean
  pick: () => void
}

/** The add/remove (or reveal/hide) switch at the end of the stage toolbar. */
export function ModeToggle({ items, disabled }: { items: ModeItem[]; disabled?: boolean }) {
  return (
    <div className="segmented" role="group" aria-label="Modus">
      {items.map(({ label, icon, on, pick }) => (
        <button key={label} aria-label={label} title={label} aria-pressed={on} disabled={disabled} onClick={pick}>
          <Icon name={icon} />
          <span className="label">{label}</span>
        </button>
      ))}
    </div>
  )
}

/**
 * A number typed as text (German comma accepted), applied on Enter or blur: live updates would jump
 * through every prefix ("7" on the way to "75"). Escape restores the current value.
 */
export function ValueInput({ label, value, onCommit }: { label: string; value: number; onCommit: (v: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    const v = draft === null ? Number.NaN : Number(draft.replace(',', '.'))
    if (Number.isFinite(v)) onCommit(v)
    setDraft(null)
  }
  return (
    <input
      inputMode="decimal"
      aria-label={label}
      value={draft ?? String(Math.round(value * 10) / 10).replace('.', ',')}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit()
        if (e.key === 'Escape') setDraft(null)
      }}
      onBlur={commit}
    />
  )
}

/** Open sections, kept while the app runs so switching layers or tabs does not close them again. */
const openFolds = new Set<string>()

/** A collapsible panel section for rarely used settings; starts closed. */
export function Fold({ id, title, className, children }: { id: string; title: string; className?: string; children: ReactNode }) {
  return (
    <details
      className={className ? `fold ${className}` : 'fold'}
      open={openFolds.has(id)}
      onToggle={(e) => (e.currentTarget.open ? openFolds.add(id) : openFolds.delete(id))}
    >
      <summary>{title}</summary>
      {children}
    </details>
  )
}

interface MenuItem {
  label: string
  icon: string
  onClick: () => void
}

/** ⋮ button with a small popover menu below it; closes on outside click and Escape (popover API). */
export function RowMenu({ id, label, items }: { id: string; label: string; items: MenuItem[] }) {
  const anchor = `--${id}`
  return (
    <>
      <button className="icon-btn" popoverTarget={id} aria-label={label} title="Weitere Aktionen" style={{ anchorName: anchor }}>
        <Icon name="more_vert" />
      </button>
      <div id={id} popover="auto" className="row-menu" role="menu" style={{ positionAnchor: anchor }}>
        {items.map((item) => (
          <button
            key={item.label}
            role="menuitem"
            onClick={(e) => {
              e.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover()
              item.onClick()
            }}
          >
            <Icon name={item.icon} />
            {item.label}
          </button>
        ))}
      </div>
    </>
  )
}

/**
 * onKeyDown for a role="tablist": arrow keys, Home and End move to a tab and select it (WAI-ARIA tabs with
 * automatic activation). Give the selected tab tabIndex 0 and the others -1, so Tab enters the list once.
 */
export function tablistKeys(e: KeyboardEvent<HTMLElement>) {
  const tabs = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')]
  const i = tabs.findIndex((t) => t === document.activeElement)
  const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]
  if (i < 0 || to === undefined) return
  e.preventDefault()
  const tab = tabs[(to + tabs.length) % tabs.length]
  tab?.focus()
  tab?.click()
}
