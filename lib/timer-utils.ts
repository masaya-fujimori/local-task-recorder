import type { TimerSession } from "@/types/timer"
import type { Task } from "@/types/task"
import type { Project } from "@/types/project"

// Format seconds to HH:MM:SS
export function formatTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60

  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`
}

// Convert timer session to task (fallback function)
export function timerSessionToTask(
  session: TimerSession,
  project: Project,
  employeeCode: string,
  employeeName: string,
): Task {
  const totalSeconds = session.duration
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)

  return {
    id: session.id,
    projectCode: project.projectCode,
    projectName: project.projectName,
    processCode: project.processCode,
    processName: project.processName,
    processDetailCode: project.processDetailCode,
    processDetailName: project.processDetailName,
    workDate: session.date,
    hoursWorked: hours,
    minutesWorked: minutes,
    regularOvertime: 0,
    nightOvertime: 0,
    holidayOvertime: 0,
    holidayNightOvertime: 0,
    amount: "0",
    // Basic work description for fallback
    workDescription: "タイマーによる作業記録",
    timeDisplay: `${hours}:${minutes.toString().padStart(2, "0")}`,
    minutesTotal: hours * 60 + minutes,
  }
}

// Get today's date in YYYY-MM-DD format
export function getTodayDate(): string {
  const today = new Date()
  return today.toISOString().split("T")[0]
}
