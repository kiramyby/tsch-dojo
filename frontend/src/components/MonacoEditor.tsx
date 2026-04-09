import { useRef, useEffect, useCallback } from 'react'
import Editor, { useMonaco } from '@monaco-editor/react'
import type * as Monaco from 'monaco-editor'
import { useStore } from '../store/useStore'
import { themes } from '../theme'

// @type-challenges/utils type declarations
const UTILS_DTS = `
declare module '@type-challenges/utils' {
  export type Expect<T extends true> = T
  export type ExpectTrue<T extends true> = T
  export type ExpectFalse<T extends false> = T
  export type IsTrue<T extends true> = T
  export type IsFalse<T extends false> = T
  export type Equal<X, Y> =
    (<T>() => T extends X ? 1 : 2) extends
    (<T>() => T extends Y ? 1 : 2) ? true : false
  export type NotEqual<X, Y> = true extends Equal<X, Y> ? false : true
  export type IsAny<T> = 0 extends (1 & T) ? true : false
  export type NotAny<T> = true extends IsAny<T> ? false : true
  export type Debug<T> = { [K in keyof T]: T[K] }
  export type MergeInsertions<T> = T extends object ? { [K in keyof T]: MergeInsertions<T[K]> } : T
  export type Alike<X, Y> = Equal<MergeInsertions<X>, MergeInsertions<Y>>
  export type ExpectExtends<VALUE, EXPECTED> = EXPECTED extends VALUE ? true : false
  export type ExpectValidArgs<FUNC extends (...args: any[]) => any, ARGS extends any[]> = ARGS extends Parameters<FUNC> ? true : false
  export type UnionToIntersection<U> = (U extends any ? (k: U) => void : never) extends (k: infer I) => void ? I : never
}
`

interface Props {
  code: string
  onChange: (code: string) => void
  testCases?: string
  height?: string
}

export function MonacoEditor({ code, onChange, testCases, height = '100%' }: Props) {
  const { appTheme } = useStore()
  const c = themes[appTheme]
  const monaco = useMonaco()
  const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null)

  // Configure Monaco TS once it's loaded
  useEffect(() => {
    if (!monaco) return

    const ts = monaco.languages.typescript.typescriptDefaults

    ts.setCompilerOptions({
      strict: true,
      noEmit: true,
      target: monaco.languages.typescript.ScriptTarget.ES2020,
      moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
      module: monaco.languages.typescript.ModuleKind.ESNext,
      noUnusedLocals: false,
      noUnusedParameters: false,
    })

    // Add @type-challenges/utils
    ts.addExtraLib(UTILS_DTS, 'file:///node_modules/@type-challenges/utils/index.d.ts')

    ts.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
    })
  }, [monaco])

  // Load test cases as a virtual file so TS can type-check between them
  useEffect(() => {
    if (!monaco || !testCases) return

    const uri = monaco.Uri.parse('file:///test-cases.ts')
    const existing = monaco.editor.getModel(uri)

    if (existing) {
      if (existing.getValue() !== testCases) existing.setValue(testCases)
    } else {
      monaco.editor.createModel(testCases, 'typescript', uri)
    }

    return () => {
      // Don't dispose on every testCases change — only when unmounted
    }
  }, [monaco, testCases])

  const handleMount = useCallback(
    (editor: Monaco.editor.IStandaloneCodeEditor) => {
      editorRef.current = editor
    },
    []
  )

  return (
    <Editor
      height={height}
      defaultLanguage="typescript"
      value={code}
      onChange={(v) => onChange(v ?? '')}
      onMount={handleMount}
      path="file:///solution.ts"
      theme={c.monacoTheme}
      options={{
        fontSize: 14,
        fontFamily: '"JetBrains Mono", "Fira Code", "Cascadia Code", Menlo, monospace',
        fontLigatures: true,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        lineNumbers: 'on',
        renderLineHighlight: 'line',
        suggestOnTriggerCharacters: true,
        quickSuggestions: {
          other: true,
          comments: false,
          strings: false,
        },
        // Basic inline completion (word-based, no AI ghost text)
        inlineSuggest: { enabled: true, mode: 'subword' },
        wordBasedSuggestions: 'currentDocument',
        tabCompletion: 'onlySnippets',
        hover: { enabled: true },
        parameterHints: { enabled: true },
        suggest: {
          showKeywords: true,
          showSnippets: true,
          showFiles: false,
          showReferences: true,
          showColors: false,
          showFolders: false,
          showTypeParameters: true,
          showMethods: true,
          showFunctions: true,
          showConstructors: true,
          showFields: true,
          showVariables: true,
          showClasses: true,
          showStructs: true,
          showInterfaces: true,
          showModules: true,
          showProperties: true,
          showEvents: false,
          showOperators: false,
          showUnits: false,
          showValues: true,
          showEnums: true,
          showEnumMembers: true,
        },
        padding: { top: 12, bottom: 12 },
        overviewRulerBorder: false,
        hideCursorInOverviewRuler: true,
        scrollbar: {
          verticalScrollbarSize: 6,
          horizontalScrollbarSize: 6,
        },
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: true, indentation: true },
      }}
    />
  )
}
