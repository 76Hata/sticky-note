import { AUTHOR_CREDIT, AUTHOR_LINKS } from '@shared/author'
import { COLOR_HEX } from '@shared/types'
import { DragStrip } from '@/features/windows/components/DragStrip'
import { useEffect, useState } from 'react'

export function AboutPage() {
  const [version, setVersion] = useState('')

  useEffect(() => {
    void window.sticky.getAppInfo().then((info) => {
      setVersion(info.version)
    })
  }, [])

  return (
    <div className="flex h-full flex-col" style={{ backgroundColor: COLOR_HEX.yellow }}>
      <DragStrip
        onMinimize={() => {
          void window.sticky.minimizeSelf()
        }}
        onClose={() => {
          void window.sticky.closeAbout()
        }}
      />
      <div className="app-no-drag flex min-h-0 flex-1 flex-col px-5 pb-5 pt-3 text-neutral-800">
        <h1 className="text-lg font-bold">作者情報</h1>
        {version ? <p className="mt-1 text-xs text-black/50">StickyNote {version}</p> : null}

        <p className="mt-6 text-base">{AUTHOR_CREDIT}</p>

        <ul className="mt-5 space-y-2 text-sm">
          {AUTHOR_LINKS.map((link) => (
            <li key={link.href}>
              <button
                type="button"
                className="text-left text-[#245bdb] underline-offset-2 hover:underline"
                onClick={() => {
                  void window.sticky.openExternal(link.href)
                }}
              >
                {link.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
