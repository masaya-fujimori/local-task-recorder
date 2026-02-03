import type { Task } from "@/types/task"
import type { TimerSession } from "@/types/timer"
import type { Project } from "@/types/project"

// プロジェクトキーを生成する関数
export function getProjectKey(projectCode: string, processCode: string, processDetailCode: string): string {
  return `${projectCode}-${processCode}-${processDetailCode || ""}`
}

// プロジェクトキーをタスクから生成
export function getProjectKeyFromTask(task: Task): string {
  return getProjectKey(task.projectCode, task.processCode, task.processDetailCode)
}

// プロジェクトキーをプロジェクトから生成
export function getProjectKeyFromProject(project: Project): string {
  return getProjectKey(project.projectCode, project.processCode, project.processDetailCode)
}

// 指定日のプロジェクト別作業時間を計算
export function calculateProjectWorkTime(
  tasks: Task[],
  timerSessions: TimerSession[],
  projects: Project[],
  targetDate: string,
  includeActiveTimers = false,
  activeTimers: Record<string, { startTime: number; duration: number }> = {},
): Record<string, { totalSeconds: number; tasks: Task[]; sessions: TimerSession[] }> {
  const result: Record<string, { totalSeconds: number; tasks: Task[]; sessions: TimerSession[] }> = {}

  // タスクから作業時間を計算
  const targetTasks = tasks.filter((task) => task.workDate === targetDate)

  targetTasks.forEach((task) => {
    const projectKey = getProjectKeyFromTask(task)

    if (!result[projectKey]) {
      result[projectKey] = { totalSeconds: 0, tasks: [], sessions: [] }
    }

    result[projectKey].totalSeconds += (task.hoursWorked || 0) * 3600 + (task.minutesWorked || 0) * 60
    result[projectKey].tasks.push(task)
  })

  // タイマーセッションから作業時間を計算
  const targetSessions = timerSessions.filter((session) => session.date === targetDate)

  targetSessions.forEach((session) => {
    const project = projects.find((p) => p.id === session.projectId)
    if (project) {
      const projectKey = getProjectKeyFromProject(project)

      if (!result[projectKey]) {
        result[projectKey] = { totalSeconds: 0, tasks: [], sessions: [] }
      }

      result[projectKey].totalSeconds += session.duration
      result[projectKey].sessions.push(session)
    }
  })

  // アクティブタイマーを含める場合
  if (includeActiveTimers) {
    Object.entries(activeTimers).forEach(([projectId, timer]) => {
      const project = projects.find((p) => p.id === projectId)
      if (project) {
        const projectKey = getProjectKeyFromProject(project)

        if (!result[projectKey]) {
          result[projectKey] = { totalSeconds: 0, tasks: [], sessions: [] }
        }

        result[projectKey].totalSeconds += timer.duration
      }
    })
  }

  return result
}

// 指定期間のプロジェクト別作業時間を計算
export function calculateProjectWorkTimeForPeriod(
  tasks: Task[],
  timerSessions: TimerSession[],
  projects: Project[],
  startDate: string,
  endDate: string,
  includeActiveTimers = false,
  activeTimers: Record<string, { startTime: number; duration: number }> = {},
): Record<string, { totalSeconds: number; tasks: Task[]; sessions: TimerSession[] }> {
  const result: Record<string, { totalSeconds: number; tasks: Task[]; sessions: TimerSession[] }> = {}

  // タスクから作業時間を計算（期間内）
  const periodTasks = tasks.filter((task) => task.workDate >= startDate && task.workDate <= endDate)

  periodTasks.forEach((task) => {
    const projectKey = getProjectKeyFromTask(task)

    if (!result[projectKey]) {
      result[projectKey] = { totalSeconds: 0, tasks: [], sessions: [] }
    }

    result[projectKey].totalSeconds += (task.hoursWorked || 0) * 3600 + (task.minutesWorked || 0) * 60
    result[projectKey].tasks.push(task)
  })

  // タイマーセッションから作業時間を計算（期間内）
  const periodSessions = timerSessions.filter((session) => session.date >= startDate && session.date <= endDate)

  periodSessions.forEach((session) => {
    const project = projects.find((p) => p.id === session.projectId)
    if (project) {
      const projectKey = getProjectKeyFromProject(project)

      if (!result[projectKey]) {
        result[projectKey] = { totalSeconds: 0, tasks: [], sessions: [] }
      }

      result[projectKey].totalSeconds += session.duration
      result[projectKey].sessions.push(session)
    }
  })

  // アクティブタイマーを含める場合（今日が期間内の場合のみ）
  if (includeActiveTimers) {
    const today = getJSTDateString(new Date())
    if (today >= startDate && today <= endDate) {
      Object.entries(activeTimers).forEach(([projectId, timer]) => {
        const project = projects.find((p) => p.id === projectId)
        if (project) {
          const projectKey = getProjectKeyFromProject(project)

          if (!result[projectKey]) {
            result[projectKey] = { totalSeconds: 0, tasks: [], sessions: [] }
          }

          result[projectKey].totalSeconds += timer.duration
        }
      })
    }
  }

  return result
}

// JST（日本標準時）で日付文字列を取得
function getJSTDateString(date: Date): string {
  const year = date.getFullYear()
  const month = (date.getMonth() + 1).toString().padStart(2, "0")
  const day = date.getDate().toString().padStart(2, "0")
  return `${year}-${month}-${day}`
}

// 今月の開始日と終了日を取得（JSTベース）
export function getCurrentMonthRange(referenceDate?: Date): { startDate: string; endDate: string } {
  return getCurrentMonthRangeJST(referenceDate)
}

// JST（日本標準時）ベースで指定月の開始日と終了日を取得
export function getCurrentMonthRangeJST(referenceDate?: Date): { startDate: string; endDate: string } {
  const date = referenceDate || new Date()

  // JSTでの年月を取得
  const year = date.getFullYear()
  const month = date.getMonth() + 1 // 1-12

  // 月の開始日と終了日を文字列で直接構築（JSTベース）
  const startDate = `${year}-${month.toString().padStart(2, "0")}-01`

  // 月の最終日を計算
  const lastDay = new Date(year, month, 0).getDate() // 次の月の0日 = 今月の最終日
  const endDate = `${year}-${month.toString().padStart(2, "0")}-${lastDay.toString().padStart(2, "0")}`

  return { startDate, endDate }
}

// プロジェクトの作業時間を取得
export function getProjectWorkTime(
  projectKey: string,
  tasks: Task[],
  timerSessions: TimerSession[],
  projects: Project[],
  targetDate: string,
  includeActiveTimers = false,
  activeTimers: Record<string, { startTime: number; duration: number }> = {},
): number {
  const workTimeData = calculateProjectWorkTime(
    tasks,
    timerSessions,
    projects,
    targetDate,
    includeActiveTimers,
    activeTimers,
  )

  return workTimeData[projectKey]?.totalSeconds || 0
}

// プロジェクトの期間別作業時間を取得
export function getProjectWorkTimeForPeriod(
  projectKey: string,
  tasks: Task[],
  timerSessions: TimerSession[],
  projects: Project[],
  startDate: string,
  endDate: string,
  includeActiveTimers = false,
  activeTimers: Record<string, { startTime: number; duration: number }> = {},
): number {
  const workTimeData = calculateProjectWorkTimeForPeriod(
    tasks,
    timerSessions,
    projects,
    startDate,
    endDate,
    includeActiveTimers,
    activeTimers,
  )

  return workTimeData[projectKey]?.totalSeconds || 0
}

// 秒を時間:分:秒形式に変換
export function formatSeconds(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60

  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`
}

// 秒を時間:分形式に変換
export function formatSecondsToHM(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)

  return `${hours}:${minutes.toString().padStart(2, "0")}`
}
