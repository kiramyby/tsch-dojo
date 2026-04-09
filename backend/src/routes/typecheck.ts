import Elysia, { t } from 'elysia'
import fs from 'fs'
import path from 'path'
import os from 'os'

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

interface TypeCheckError {
  file: string
  line: number
  col: number
  message: string
  code: number
}

function parseTscOutput(output: string): TypeCheckError[] {
  const errors: TypeCheckError[] = []
  const regex = /([^(\n]+)\((\d+),(\d+)\): error TS(\d+): (.+)/g
  let match
  while ((match = regex.exec(output)) !== null) {
    const [, file, line, col, code, message] = match
    errors.push({
      file: path.basename(file.trim()),
      line: parseInt(line, 10),
      col: parseInt(col, 10),
      message: message.trim(),
      code: parseInt(code, 10),
    })
  }
  return errors
}

export const typecheckPlugin = new Elysia({ prefix: '/typecheck' }).post(
  '/',
  async ({ body }) => {
    const { code, testCases } = body
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tc-'))

    try {
      fs.writeFileSync(path.join(tmpDir, 'solution.ts'), code)
      fs.writeFileSync(
        path.join(tmpDir, 'test-cases.ts'),
        `/// <reference path="./solution.ts" />\n${testCases}`
      )

      fs.mkdirSync(path.join(tmpDir, 'node_modules', '@type-challenges', 'utils'), {
        recursive: true,
      })
      fs.writeFileSync(
        path.join(tmpDir, 'node_modules', '@type-challenges', 'utils', 'index.d.ts'),
        UTILS_DTS
      )
      fs.writeFileSync(
        path.join(tmpDir, 'node_modules', '@type-challenges', 'utils', 'package.json'),
        JSON.stringify({ name: '@type-challenges/utils', version: '0.1.1', types: 'index.d.ts' })
      )
      fs.writeFileSync(
        path.join(tmpDir, 'tsconfig.json'),
        JSON.stringify({
          compilerOptions: {
            strict: true,
            noEmit: true,
            target: 'ES2022',
            module: 'ESNext',
            moduleResolution: 'node',
            skipLibCheck: false,
          },
          include: ['*.ts'],
        })
      )

      const tscPath = process.env.TSC_PATH || 'tsc'
      const proc = Bun.spawn([tscPath, '--noEmit', '--pretty', 'false'], {
        cwd: tmpDir,
        stdout: 'pipe',
        stderr: 'pipe',
      })

      const [stdout, stderr] = await Promise.all([
        new Response(proc.stdout).text(),
        new Response(proc.stderr).text(),
      ])
      await proc.exited

      return {
        passed: proc.exitCode === 0,
        errors: parseTscOutput(stdout + stderr),
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    }
  },
  {
    body: t.Object({ code: t.String(), testCases: t.String() }),
  }
)
