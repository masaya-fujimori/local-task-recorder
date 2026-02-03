export interface TimerSession {
  id: string
  projectId: string
  startTime: number
  endTime: number | null
  duration: number
  date: string
}
