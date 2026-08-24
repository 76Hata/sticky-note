export const LOCALES = ['ja', 'en'] as const
export type Locale = (typeof LOCALES)[number]

const ja = {
  untitled: '無題',
  welcomeTitle: 'はじめに',
  welcomeBody: [
    '# ようこそ',
    '',
    'この付箋は **Markdown** と **Mermaid** に対応しています。',
    '',
    '- 新しいウィンドウ、または既存ウィンドウのタブとして追加できます',
    '- 作成後も、右クリックの「表示形式」から切り替えられます',
    '',
    '```mermaid',
    'flowchart LR',
    '  A[新しいウィンドウ] --> C[付箋]',
    '  B[既存ウィンドウのタブ] --> C',
    '  C --> D[あとから変更可能]',
    '```',
    ''
  ].join('\n'),
  trayTooltip: '付箋',
  trayNewNote: '新しい付箋',
  trayVisible: '表示中',
  trayHidden: '非表示',
  trayOrphan: '未配置',
  trayShowAll: 'すべての付箋を表示',
  trayAbout: '作者について',
  trayQuit: '終了',
  trayLanguage: '言語',
  languageJapanese: '日本語',
  languageEnglish: 'English',
  colorYellow: '黄',
  colorPink: '桃',
  colorBlue: '青',
  colorGreen: '緑',
  colorPurple: '紫',
  colorOrange: '橙',
  menuAddWindow: '新しいウィンドウで追加',
  menuAddTab: 'このウィンドウにタブとして追加',
  menuPlacement: '表示形式',
  menuDetach: '独立ウィンドウにする',
  menuAttach: '既存ウィンドウのタブにする',
  menuAttachTo: '{title}（{count}）にタブ追加',
  menuNoAttachTarget: '追加できるウィンドウがありません',
  menuColor: '色',
  menuPin: '最前面に固定',
  menuUnpin: '最前面を解除',
  menuDelete: '削除',
  menuMinimize: '最小化',
  menuClose: '閉じる',
  menuAbout: '作者について',
  deleteConfirm: 'この付箋を削除しますか？',
  deleteCancel: 'キャンセル',
  windowClosed: 'このウィンドウは閉じられました',
  dragMove: 'ドラッグして移動',
  clickToEdit: 'クリックで編集、ドラッグで移動',
  titleLabel: 'タイトル',
  titlePlaceholder: 'タイトル',
  bodyLabel: '本文',
  bodyPlaceholder: 'Markdown と mermaid が使えます',
  emptyPreview: 'クリックして書き始める。ドラッグで移動できます。',
  drawingChart: '図を描画しています…',
  mermaidError: '図の描画に失敗しました',
  mermaidSyntaxError: 'Mermaid の構文エラー',
  tabList: '付箋タブ',
  tabPrev: '左のタブを表示',
  tabNext: '右のタブを表示',
  tabReorder: 'ドラッグして並べ替え',
  aboutTitle: '作者情報',
  aboutGithub: 'GitHubプロフィール'
} as const

const en: { [K in keyof typeof ja]: string } = {
  untitled: 'Untitled',
  welcomeTitle: 'Getting started',
  welcomeBody: [
    '# Welcome',
    '',
    'This sticky note supports **Markdown** and **Mermaid**.',
    '',
    '- Add a note as a new window or as a tab in an existing window',
    '- You can change the placement later from the right-click menu',
    '',
    '```mermaid',
    'flowchart LR',
    '  A[New window] --> C[Sticky note]',
    '  B[Tab in existing window] --> C',
    '  C --> D[Change later]',
    '```',
    ''
  ].join('\n'),
  trayTooltip: 'Sticky notes',
  trayNewNote: 'New note',
  trayVisible: 'Visible',
  trayHidden: 'Hidden',
  trayOrphan: 'Unassigned',
  trayShowAll: 'Show all notes',
  trayAbout: 'About the author',
  trayQuit: 'Quit',
  trayLanguage: 'Language',
  languageJapanese: '日本語',
  languageEnglish: 'English',
  colorYellow: 'Yellow',
  colorPink: 'Pink',
  colorBlue: 'Blue',
  colorGreen: 'Green',
  colorPurple: 'Purple',
  colorOrange: 'Orange',
  menuAddWindow: 'Add in a new window',
  menuAddTab: 'Add as a tab in this window',
  menuPlacement: 'Placement',
  menuDetach: 'Move to its own window',
  menuAttach: 'Add as a tab in another window',
  menuAttachTo: 'Add as a tab in {title} ({count})',
  menuNoAttachTarget: 'No windows available',
  menuColor: 'Color',
  menuPin: 'Always on top',
  menuUnpin: 'Disable always on top',
  menuDelete: 'Delete',
  menuMinimize: 'Minimize',
  menuClose: 'Close',
  menuAbout: 'About the author',
  deleteConfirm: 'Delete this sticky note?',
  deleteCancel: 'Cancel',
  windowClosed: 'This window was closed',
  dragMove: 'Drag to move',
  clickToEdit: 'Click to edit, drag to move',
  titleLabel: 'Title',
  titlePlaceholder: 'Title',
  bodyLabel: 'Body',
  bodyPlaceholder: 'Markdown and mermaid are supported',
  emptyPreview: 'Click to start writing. Drag to move.',
  drawingChart: 'Drawing diagram…',
  mermaidError: 'Failed to render the diagram',
  mermaidSyntaxError: 'Mermaid syntax error',
  tabList: 'Note tabs',
  tabPrev: 'Show previous tab',
  tabNext: 'Show next tab',
  tabReorder: 'Drag to reorder',
  aboutTitle: 'Author',
  aboutGithub: 'GitHub profile'
}

export type MessageKey = keyof typeof ja

const dictionaries: Record<Locale, Record<MessageKey, string>> = { ja, en }

export function detectLocale(osLocale: string): Locale {
  return osLocale.toLowerCase().startsWith('ja') ? 'ja' : 'en'
}

export function t(locale: Locale, key: MessageKey): string {
  return dictionaries[locale][key] ?? dictionaries.ja[key]
}

export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, name: string) => String(values[name] ?? ''))
}

export function untitledLabel(locale: Locale, title: string): string {
  const trimmed = title.trim()
  return trimmed.length > 0 ? trimmed : t(locale, 'untitled')
}

export function createWelcomeContent(locale: Locale): string {
  return t(locale, 'welcomeBody')
}
