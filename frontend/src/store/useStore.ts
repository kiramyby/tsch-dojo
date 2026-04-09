import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ChallengeMeta, ChallengeDetail, TypeCheckResult } from '../types'
import type { Theme } from '../theme'

type View = 'dashboard' | 'list' | 'challenge'

interface AppStore {
  // Theme
  appTheme: Theme
  toggleTheme: () => void

  // Navigation
  view: View
  currentChallengeId: string | null

  // Data
  challenges: ChallengeMeta[]
  currentChallenge: ChallengeDetail | null

  // Editor state (persisted per challenge)
  codeMap: Record<string, string> // challengeId -> current code

  // Type check
  typeCheckResult: TypeCheckResult | null
  isChecking: boolean

  // Timer (session only, not persisted)
  timerSeconds: number
  timerRunning: boolean
  timerStarted: number | null // timestamp

  // UI panels
  rightPanel: 'knowledge' | 'hint' | 'diff' | 'explain' | null

  // Actions
  setView: (view: View) => void
  setChallenges: (challenges: ChallengeMeta[]) => void
  setCurrentChallenge: (challenge: ChallengeDetail | null) => void
  setCode: (challengeId: string, code: string) => void
  setTypeCheckResult: (result: TypeCheckResult | null) => void
  setChecking: (v: boolean) => void
  startTimer: () => void
  stopTimer: () => void
  tickTimer: () => void
  resetTimer: () => void
  setRightPanel: (panel: AppStore['rightPanel']) => void
  updateChallengeProgress: (id: string, progress: Partial<ChallengeMeta['progress']>) => void
}

export const useStore = create<AppStore>()(
  persist(
    (set, get) => ({
      appTheme: 'dark' as Theme,
      toggleTheme: () =>
        set((s) => ({ appTheme: s.appTheme === 'dark' ? 'light' : 'dark' })),

      view: 'dashboard',
      currentChallengeId: null,
      challenges: [],
      currentChallenge: null,
      codeMap: {},
      typeCheckResult: null,
      isChecking: false,
      timerSeconds: 0,
      timerRunning: false,
      timerStarted: null,
      rightPanel: 'knowledge',

      setView: (view) => set({ view }),

      setChallenges: (challenges) => set({ challenges }),

      setCurrentChallenge: (challenge) => {
        if (!challenge) {
          set({ currentChallenge: null, currentChallengeId: null, typeCheckResult: null })
          return
        }
        const existing = get().codeMap[challenge.id]
        if (!existing && challenge.progress.last_code) {
          set((s) => ({ codeMap: { ...s.codeMap, [challenge.id]: challenge.progress.last_code! } }))
        }
        set({
          currentChallenge: challenge,
          currentChallengeId: challenge.id,
          typeCheckResult: null,
          timerSeconds: 0,
          timerRunning: false,
        })
      },

      setCode: (challengeId, code) =>
        set((s) => ({ codeMap: { ...s.codeMap, [challengeId]: code } })),

      setTypeCheckResult: (result) => set({ typeCheckResult: result }),
      setChecking: (v) => set({ isChecking: v }),

      startTimer: () => set({ timerRunning: true, timerStarted: Date.now() }),

      stopTimer: () => {
        const { timerStarted, timerSeconds } = get()
        if (timerStarted) {
          const extra = Math.floor((Date.now() - timerStarted) / 1000)
          set({ timerRunning: false, timerSeconds: timerSeconds + extra, timerStarted: null })
        } else {
          set({ timerRunning: false })
        }
      },

      tickTimer: () => {
        const { timerRunning, timerStarted, timerSeconds } = get()
        if (timerRunning && timerStarted) {
          const extra = Math.floor((Date.now() - timerStarted) / 1000)
          set({ timerSeconds: timerSeconds + extra, timerStarted: Date.now() })
        }
      },

      resetTimer: () => set({ timerSeconds: 0, timerRunning: false, timerStarted: null }),

      setRightPanel: (panel) =>
        set((s) => ({ rightPanel: s.rightPanel === panel ? null : panel })),

      updateChallengeProgress: (id, progress) =>
        set((s) => ({
          challenges: s.challenges.map((c) =>
            c.id === id ? { ...c, progress: { ...c.progress, ...progress } } : c
          ),
          currentChallenge:
            s.currentChallenge?.id === id
              ? {
                  ...s.currentChallenge,
                  progress: { ...s.currentChallenge.progress, ...progress },
                }
              : s.currentChallenge,
        })),
    }),
    {
      name: 'tc-practice',
      partialize: (s) => ({ codeMap: s.codeMap, appTheme: s.appTheme }),
    }
  )
)
