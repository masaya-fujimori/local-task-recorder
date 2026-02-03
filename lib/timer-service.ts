import type { Project } from "@/types/project"
import type { Task } from "@/types/task"
import type { TimerSession } from "@/types/timer"
import type { UserInfo } from "@/types/user"
import { formatTime, getTodayDate } from "@/lib/timer-utils"
import {
  saveActiveTimer,
  deleteActiveTimer,
  getAllActiveTimers,
  saveTimerSession,
  saveTask,
  getData,
  type ActiveTimer,
} from "@/lib/db"

// BroadcastChannel for cross-tab communication
let timerChannel: BroadcastChannel | null = null

// Initialize the timer channel
export function initTimerChannel(): BroadcastChannel {
  if (!timerChannel && typeof BroadcastChannel !== "undefined") {
    timerChannel = new BroadcastChannel("timer-channel")
  }
  return timerChannel as BroadcastChannel
}

// Stop all active timers except the specified one
export async function stopAllActiveTimersExcept(
  excludeTaskId?: string,
): Promise<{ session: TimerSession; task: Task }[]> {
  const activeTimers = await getAllActiveTimers()
  const results: { session: TimerSession; task: Task }[] = []

  for (const timer of activeTimers) {
    if (timer.projectId !== excludeTaskId) {
      const result = await stopTaskTimer(timer.projectId)
      if (result) {
        results.push(result)
      }
    }
  }

  return results
}

// Start a timer for a task (modified to stop other timers first)
export async function startTaskTimer(taskId: string): Promise<void> {
  // Stop all other active timers first
  await stopAllActiveTimersExcept(taskId)

  const now = Date.now()
  const timer: ActiveTimer = {
    projectId: taskId, // Using taskId as projectId for compatibility
    startTime: now,
    lastUpdated: now,
  }

  await saveActiveTimer(timer)

  // Notify other tabs
  if (timerChannel) {
    timerChannel.postMessage({
      type: "TIMER_STARTED",
      projectId: taskId,
      startTime: now,
    })
  }
}

// Stop a timer and update the task
export async function stopTaskTimer(taskId: string): Promise<{ session: TimerSession; task: Task } | null> {
  // Get the active timer
  const activeTimers = await getAllActiveTimers()
  const timer = activeTimers.find((t) => t.projectId === taskId)

  if (!timer) return null

  const now = Date.now()
  const duration = Math.floor((now - timer.startTime) / 1000)
  const todayDate = getTodayDate()

  // Get the task
  const task = await getData<Task>("tasks", taskId)
  if (!task) return null

  // Create a new timer session
  const newSession: TimerSession = {
    id: now.toString(),
    projectId: taskId, // Using taskId for session tracking
    startTime: timer.startTime,
    endTime: now,
    duration,
    date: todayDate,
  }

  // Save the session
  await saveTimerSession(newSession)

  // Delete the active timer
  await deleteActiveTimer(taskId)

  // Update task time
  const additionalHours = Math.floor(duration / 3600)
  const additionalMinutes = Math.floor((duration % 3600) / 60)

  const currentTotalMinutes = (task.hoursWorked || 0) * 60 + (task.minutesWorked || 0)
  const newTotalMinutes = currentTotalMinutes + additionalHours * 60 + additionalMinutes

  const newHours = Math.floor(newTotalMinutes / 60)
  const newMinutes = newTotalMinutes % 60

  const updatedTask: Task = {
    ...task,
    hoursWorked: newHours,
    minutesWorked: newMinutes,
    timeDisplay: `${newHours}:${newMinutes.toString().padStart(2, "0")}`,
    minutesTotal: newTotalMinutes,
  }

  // Save the updated task
  await saveTask(updatedTask)

  // Notify other tabs
  if (timerChannel) {
    timerChannel.postMessage({
      type: "TIMER_STOPPED",
      projectId: taskId,
      taskUpdated: true,
    })
  }

  return { session: newSession, task: updatedTask }
}

// Calculate current duration for an active timer
export function calculateDuration(startTime: number): number {
  return Math.floor((Date.now() - startTime) / 1000)
}

// Format the timer display
export function formatTimerDisplay(startTime: number): string {
  const duration = calculateDuration(startTime)
  return formatTime(duration)
}

// Legacy functions for compatibility (can be removed if not used elsewhere)
export async function startTimer(projectId: string): Promise<void> {
  return startTaskTimer(projectId)
}

export async function stopTimer(
  projectId: string,
  project: Project,
  userInfo: UserInfo,
): Promise<{ session: TimerSession; task: Task; isNewTask: boolean } | null> {
  const result = await stopTaskTimer(projectId)
  if (result) {
    return { ...result, isNewTask: false }
  }
  return null
}
