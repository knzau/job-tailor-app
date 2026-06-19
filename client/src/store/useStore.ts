import { create } from 'zustand'

interface FormData {
  job: string
  cv: File | null
  language: string
}

interface ResultData {
  cv: string
  coverLetter: string
  fitScore: number
  matchedSkills: string[]
  missingSkills: string[]
}

interface AppState {
  formData: FormData
  result: ResultData | null
  isLoading: boolean
  error: string | null
  setFormData: (data: Partial<FormData>) => void
  setResult: (data: ResultData) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  reset: () => void
}

const initialState = {
  formData: {
    job: '',
    cv: null,
    language: 'English',
  },
  result: null,
  isLoading: false,
  error: null,
}

export const useStore = create<AppState>((set) => ({
  ...initialState,
  setFormData: (data) =>
    set((state) => ({
      formData: { ...state.formData, ...data },
    })),
  setResult: (data) => set({ result: data }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  reset: () => set(initialState),
}))
