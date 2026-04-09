export interface KnowledgeTopic {
  title: string
  description: string
  syntax: string
  examples: string[]
  links: string[]
  tags: string[]
}

const KNOWLEDGE_BASE: KnowledgeTopic[] = [
  {
    title: 'Conditional Types',
    description:
      'Types that select one of two possible types based on whether a type relationship is satisfied. `T extends U ? X : Y` — if T is assignable to U, resolves to X, otherwise Y.',
    syntax: 'T extends U ? X : Y',
    examples: [
      'type IsString<T> = T extends string ? true : false',
      'type Flatten<T> = T extends Array<infer Item> ? Item : T',
      '// Distributive: applied to each union member separately\ntype ToArray<T> = T extends any ? T[] : never\n// ToArray<string | number> => string[] | number[]',
    ],
    links: ['https://www.typescriptlang.org/docs/handbook/2/conditional-types.html'],
    tags: ['conditional-types', 'infer'],
  },
  {
    title: 'infer Keyword',
    description:
      'Used within conditional types to declare a type variable that TypeScript infers. Must appear in the extends clause.',
    syntax: 'T extends SomeType<infer U> ? U : never',
    examples: [
      'type ReturnType<T> = T extends (...args: any[]) => infer R ? R : never',
      'type Unpack<T> = T extends Promise<infer V> ? V : T',
      'type Head<T extends any[]> = T extends [infer H, ...any[]] ? H : never',
    ],
    links: ['https://www.typescriptlang.org/docs/handbook/2/conditional-types.html#inferring-within-conditional-types'],
    tags: ['infer', 'conditional-types'],
  },
  {
    title: 'Mapped Types',
    description:
      'Create new types by transforming every property in an existing type. Uses `[K in keyof T]` syntax.',
    syntax: '{ [K in keyof T]: NewType }',
    examples: [
      'type Readonly<T> = { readonly [K in keyof T]: T[K] }',
      'type Optional<T> = { [K in keyof T]?: T[K] }',
      '// Remapping keys with as\ntype Getters<T> = { [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K] }',
      '// Filtering with never\ntype OnlyStrings<T> = { [K in keyof T as T[K] extends string ? K : never]: T[K] }',
    ],
    links: ['https://www.typescriptlang.org/docs/handbook/2/mapped-types.html'],
    tags: ['mapped-types', 'object', 'readonly'],
  },
  {
    title: 'Template Literal Types',
    description:
      'Build string types by combining literal types, similar to template literal strings in JavaScript.',
    syntax: '`prefix${T}suffix`',
    examples: [
      'type EventName<T extends string> = `on${Capitalize<T>}`',
      'type CSSProperty = `${string}-${string}`',
      'type Getters<T extends string> = `get${Capitalize<T>}`',
      '// Combined with mapped types\ntype PropEventSource<T> = {\n  on<K extends string & keyof T>(event: `${K}Changed`, cb: (v: T[K]) => void): void\n}',
    ],
    links: ['https://www.typescriptlang.org/docs/handbook/2/template-literal-types.html'],
    tags: ['template-literal'],
  },
  {
    title: 'Union & Intersection Types',
    description:
      'Union (|) means "one of these types". Intersection (&) means "all of these types combined". Distributive conditional types operate over union members individually.',
    syntax: 'A | B  /  A & B',
    examples: [
      'type StringOrNumber = string | number',
      'type Combined = { a: string } & { b: number } // { a: string; b: number }',
      '// Union to Intersection\ntype UnionToIntersection<U> =\n  (U extends any ? (k: U) => void : never) extends\n  (k: infer I) => void ? I : never',
    ],
    links: ['https://www.typescriptlang.org/docs/handbook/2/types-from-types.html'],
    tags: ['union'],
  },
  {
    title: 'keyof & typeof',
    description:
      '`keyof T` produces a union of all keys of T. `typeof x` gets the type of a value at type level.',
    syntax: 'keyof T  /  typeof value',
    examples: [
      'type Keys = keyof { a: 1; b: 2 } // "a" | "b"',
      'const obj = { x: 1, y: "hello" }\ntype ObjType = typeof obj // { x: number; y: string }',
      'type Lookup<T, K extends keyof T> = T[K]',
    ],
    links: ['https://www.typescriptlang.org/docs/handbook/2/keyof-types.html'],
    tags: ['built-in', 'object'],
  },
  {
    title: 'Recursive Types',
    description:
      'Types that reference themselves to describe recursive data structures or perform recursive type-level computations.',
    syntax: 'type Recursive<T> = T extends ... ? Recursive<...> : ...',
    examples: [
      'type DeepReadonly<T> = T extends object\n  ? { readonly [K in keyof T]: DeepReadonly<T[K]> }\n  : T',
      'type Flatten<T extends any[]> = T extends [infer H, ...infer Tail]\n  ? H extends any[] ? [...Flatten<H>, ...Flatten<Tail>] : [H, ...Flatten<Tail>]\n  : []',
    ],
    links: ['https://www.typescriptlang.org/docs/handbook/2/conditional-types.html'],
    tags: ['deep', 'recursive'],
  },
  {
    title: 'Tuple Types & Variadic Tuples',
    description:
      'Fixed-length arrays with known types at each position. Variadic tuple types use `...T` to spread tuples.',
    syntax: '[A, B, C]  /  [...T, ...U]',
    examples: [
      'type Pair = [string, number]',
      'type Head<T extends any[]> = T extends [infer H, ...any[]] ? H : never',
      'type Tail<T extends any[]> = T extends [any, ...infer T] ? T : never',
      'type Concat<T extends any[], U extends any[]> = [...T, ...U]',
    ],
    links: ['https://www.typescriptlang.org/docs/handbook/2/objects.html#tuple-types'],
    tags: ['tuple'],
  },
  {
    title: 'Built-in Utility Types',
    description:
      'TypeScript provides built-in generic types for common transformations.',
    syntax: 'Partial<T>, Required<T>, Readonly<T>, Pick<T,K>, Omit<T,K>, Record<K,V>, Exclude<T,U>, Extract<T,U>, NonNullable<T>, ReturnType<T>, Parameters<T>, ConstructorParameters<T>, InstanceType<T>',
    examples: [
      'type P = Partial<{ a: string; b: number }> // { a?: string; b?: number }',
      'type R = Record<"x" | "y", number> // { x: number; y: number }',
      'type E = Exclude<"a" | "b" | "c", "a"> // "b" | "c"',
    ],
    links: ['https://www.typescriptlang.org/docs/handbook/utility-types.html'],
    tags: ['built-in'],
  },
  {
    title: 'Readonly & Immutability',
    description:
      'The `readonly` modifier prevents property reassignment. `as const` creates deeply readonly literal types.',
    syntax: 'readonly T[K]  /  { readonly [K in keyof T]: T[K] }',
    examples: [
      'const arr = [1, 2, 3] as const // readonly [1, 2, 3]',
      'type Readonly<T> = { readonly [K in keyof T]: T[K] }',
      'type Mutable<T> = { -readonly [K in keyof T]: T[K] }',
    ],
    links: ['https://www.typescriptlang.org/docs/handbook/2/objects.html#readonly-properties'],
    tags: ['readonly'],
  },
  {
    title: 'String Manipulation Types',
    description:
      'Built-in intrinsic types for transforming string literal types: Uppercase, Lowercase, Capitalize, Uncapitalize.',
    syntax: 'Uppercase<S>, Lowercase<S>, Capitalize<S>, Uncapitalize<S>',
    examples: [
      'type U = Uppercase<"hello"> // "HELLO"',
      'type C = Capitalize<"world"> // "World"',
      'type G<T extends string> = `get${Capitalize<T>}`\ntype R = G<"name"> // "getName"',
    ],
    links: ['https://www.typescriptlang.org/docs/handbook/2/template-literal-types.html#intrinsic-string-manipulation-types'],
    tags: ['template-literal', 'string'],
  },
  {
    title: 'Distributive Conditional Types',
    description:
      'When a conditional type acts on a naked type parameter, it distributes over union types automatically.',
    syntax: 'T extends U ? X : Y  // T is distributed when T is a bare type parameter',
    examples: [
      '// Distributive (T is naked):\ntype IsString<T> = T extends string ? true : false\ntype R = IsString<string | number> // true | false',
      '// Non-distributive (T is wrapped):\ntype IsString2<T> = [T] extends [string] ? true : false\ntype R2 = IsString2<string | number> // false',
      'type NonNullable<T> = T extends null | undefined ? never : T',
    ],
    links: ['https://www.typescriptlang.org/docs/handbook/2/conditional-types.html#distributive-conditional-types'],
    tags: ['conditional-types', 'union'],
  },
  {
    title: 'never Type',
    description:
      '`never` represents the bottom type — the type of values that never occur. Used in exhaustive checks, filtering unions, and representing impossible states.',
    syntax: 'T extends never ? X : Y',
    examples: [
      '// Filter union members\ntype Filter<T, U> = T extends U ? never : T\ntype R = Filter<"a" | "b" | "c", "a"> // "b" | "c"',
      '// Exhaustive switch\nfunction assertNever(x: never): never { throw new Error("Unexpected") }',
      '// [never] extends [never] vs never extends never (distributes!)\ntype IsNever<T> = [T] extends [never] ? true : false',
    ],
    links: ['https://www.typescriptlang.org/docs/handbook/2/narrowing.html#the-never-type'],
    tags: ['conditional-types'],
  },
]

const tagToTopics = new Map<string, KnowledgeTopic[]>()
for (const topic of KNOWLEDGE_BASE) {
  for (const tag of topic.tags) {
    if (!tagToTopics.has(tag)) tagToTopics.set(tag, [])
    tagToTopics.get(tag)!.push(topic)
  }
}

export function getKnowledgeForTags(tags: string[]): string {
  const seen = new Set<string>()
  const topics: KnowledgeTopic[] = []

  for (const tag of tags) {
    const matches = tagToTopics.get(tag) || []
    for (const topic of matches) {
      if (!seen.has(topic.title)) {
        seen.add(topic.title)
        topics.push(topic)
      }
    }
  }

  if (topics.length === 0) return ''

  return topics
    .map(
      (t) =>
        `### ${t.title}\n${t.description}\n\nSyntax: \`${t.syntax}\`\n\nExamples:\n${t.examples.map((e) => '```typescript\n' + e + '\n```').join('\n')}`
    )
    .join('\n\n---\n\n')
}

export function getAllKnowledge(): KnowledgeTopic[] {
  return KNOWLEDGE_BASE
}

export function getKnowledgeForTag(tag: string): KnowledgeTopic[] {
  return tagToTopics.get(tag) || []
}
