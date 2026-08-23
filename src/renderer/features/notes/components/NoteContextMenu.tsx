import { formatMessage, t, type Locale } from '@shared/i18n'
import { colorLabel, untitledLabel } from '@shared/labels'
import { COLOR_HEX, NOTE_COLORS, type NoteColor } from '@shared/types'
import { useEffect, useRef } from 'react'

interface AttachTarget {
  id: string
  title: string
  noteCount: number
}

interface NoteContextMenuProps {
  locale: Locale
  x: number
  y: number
  standalone: boolean
  alwaysOnTop: boolean
  currentColor: NoteColor
  attachTargets: AttachTarget[]
  onCreateWindow: () => void
  onCreateTab: () => void
  onDetach: () => void
  onAttach: (targetWindowId: string) => void
  onChangeColor: (color: NoteColor) => void
  onToggleAlwaysOnTop: () => void
  onSetLocale: (locale: Locale) => void
  onDelete: () => void
  onMinimize: () => void
  onHide: () => void
  onAbout: () => void
  onClose: () => void
}

export function NoteContextMenu({
  locale,
  x,
  y,
  standalone,
  alwaysOnTop,
  currentColor,
  attachTargets,
  onCreateWindow,
  onCreateTab,
  onDetach,
  onAttach,
  onChangeColor,
  onToggleAlwaysOnTop,
  onSetLocale,
  onDelete,
  onMinimize,
  onHide,
  onAbout,
  onClose
}: NoteContextMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const node = menuRef.current
    if (!node) {
      return
    }
    const rect = node.getBoundingClientRect()
    const maxX = Math.max(8, window.innerWidth - rect.width - 8)
    const maxY = Math.max(8, window.innerHeight - rect.height - 8)
    node.style.left = `${Math.min(Math.max(8, x), maxX)}px`
    node.style.top = `${Math.min(Math.max(8, y), maxY)}px`
  }, [x, y])

  useEffect(() => {
    const onPointerDown = (event: PointerEvent): void => {
      if (menuRef.current?.contains(event.target as Node)) {
        return
      }
      onClose()
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  return (
    <div
      ref={menuRef}
      role="menu"
      className="absolute z-50 w-56 rounded-lg bg-white py-1 text-xs text-neutral-800 shadow-xl ring-1 ring-black/10"
      style={{ left: x, top: y }}
      onContextMenu={(event) => {
        event.preventDefault()
        event.stopPropagation()
      }}
    >
      <MenuButton
        label={t(locale, 'menuAddWindow')}
        onClick={() => {
          onCreateWindow()
          onClose()
        }}
      />
      <MenuButton
        label={t(locale, 'menuAddTab')}
        onClick={() => {
          onCreateTab()
          onClose()
        }}
      />
      <div className="my-1 h-px bg-neutral-200" />
      <p className="px-3 py-1 text-[11px] text-neutral-500">{t(locale, 'menuPlacement')}</p>
      <MenuButton
        label={t(locale, 'menuDetach')}
        disabled={standalone}
        onClick={() => {
          onDetach()
          onClose()
        }}
      />
      {attachTargets.length === 0 ? (
        <p className="px-3 py-1 text-neutral-400">{t(locale, 'menuNoAttachTarget')}</p>
      ) : (
        attachTargets.map((target) => (
          <MenuButton
            key={target.id}
            label={formatMessage(t(locale, 'menuAttachTo'), {
              title: untitledLabel(locale, target.title),
              count: target.noteCount
            })}
            onClick={() => {
              onAttach(target.id)
              onClose()
            }}
          />
        ))
      )}
      <div className="my-1 h-px bg-neutral-200" />
      <p className="px-3 py-1 text-[11px] text-neutral-500">{t(locale, 'menuColor')}</p>
      <div className="flex flex-wrap gap-1.5 px-3 py-1">
        {NOTE_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            role="menuitemradio"
            aria-checked={currentColor === color}
            title={colorLabel(locale, color)}
            className={`size-5 rounded-full border ${
              currentColor === color ? 'border-neutral-800' : 'border-black/15'
            }`}
            style={{ backgroundColor: COLOR_HEX[color] }}
            onClick={() => {
              onChangeColor(color)
              onClose()
            }}
          />
        ))}
      </div>
      <MenuButton
        label={alwaysOnTop ? t(locale, 'menuUnpin') : t(locale, 'menuPin')}
        onClick={() => {
          onToggleAlwaysOnTop()
          onClose()
        }}
      />
      <div className="my-1 h-px bg-neutral-200" />
      <p className="px-3 py-1 text-[11px] text-neutral-500">{t(locale, 'trayLanguage')}</p>
      <MenuButton
        label={`${locale === 'ja' ? '✓ ' : ''}${t(locale, 'languageJapanese')}`}
        onClick={() => {
          onSetLocale('ja')
          onClose()
        }}
      />
      <MenuButton
        label={`${locale === 'en' ? '✓ ' : ''}${t(locale, 'languageEnglish')}`}
        onClick={() => {
          onSetLocale('en')
          onClose()
        }}
      />
      <div className="my-1 h-px bg-neutral-200" />
      <MenuButton
        label={t(locale, 'menuDelete')}
        onClick={() => {
          onDelete()
          onClose()
        }}
      />
      <MenuButton
        label={t(locale, 'menuMinimize')}
        onClick={() => {
          onMinimize()
          onClose()
        }}
      />
      <MenuButton
        label={t(locale, 'menuClose')}
        onClick={() => {
          onHide()
          onClose()
        }}
      />
      <div className="my-1 h-px bg-neutral-200" />
      <MenuButton
        label={t(locale, 'menuAbout')}
        onClick={() => {
          onAbout()
          onClose()
        }}
      />
    </div>
  )
}

function MenuButton({
  label,
  disabled,
  onClick
}: {
  label: string
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      className="block w-full px-3 py-1.5 text-left hover:bg-neutral-100 disabled:text-neutral-400"
      onClick={onClick}
    >
      {label}
    </button>
  )
}
