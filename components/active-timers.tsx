"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Pause } from "lucide-react"
import type { Project } from "@/types/project"
import type { Task } from "@/types/task"
import type { TimerSession } from "@/types/timer"
import { Badge } from "@/components/ui/badge"
import { calculateProjectWorkTime, getProjectKeyFromProject, formatSecondsToHM } from "@/lib/work-time-utils"
import { getTodayDate } from "@/lib/timer-utils"

interface ActiveTimersProps {
  activeTimers: Record<string, { startTime: number; duration: number }>
  tasks: Task[]
  projects: Project[]
  timerSessions: TimerSession[]
  onStopTimer: (taskId: string) => void
}

export function ActiveTimers({ activeTimers, tasks, projects, timerSessions, onStopTimer }: ActiveTimersProps) {
  const activeTimerIds = Object.keys(activeTimers)

  if (activeTimerIds.length === 0) {
    return null
  }

  // Always use today's date for timer calculations
  const todayDate = getTodayDate()
  const todayTasks = tasks.filter((task) => task.workDate === todayDate)

  // プロジェクト別作業時間を計算（常に本日のデータを使用、アクティブタイマーを除く）
  const projectWorkTime = calculateProjectWorkTime(
    todayTasks,
    timerSessions,
    projects,
    todayDate,
    false, // アクティブタイマーは別途計算
    {},
  )

  // Get task details for active timers
  const activeTaskTimers = activeTimerIds
    .map((taskId) => {
      const task = tasks.find((t) => t.id === taskId)
      if (!task) return null

      const project = projects.find(
        (p) =>
          p.projectCode === task.projectCode &&
          p.processCode === task.processCode &&
          p.processDetailCode === task.processDetailCode,
      )

      const projectKey = getProjectKeyFromProject(
        project ||
          ({
            projectCode: task.projectCode,
            processCode: task.processCode,
            processDetailCode: task.processDetailCode,
          } as any),
      )

      const existingWorkSeconds = projectWorkTime[projectKey]?.totalSeconds || 0
      const currentTimerSeconds = activeTimers[taskId].duration
      const totalSeconds = existingWorkSeconds + currentTimerSeconds

      return {
        taskId,
        task,
        project,
        currentTimerSeconds,
        totalSeconds,
        existingWorkSeconds,
      }
    })
    .filter((item) => item !== null)

  return (
    <Card className="bg-primary/5 border-primary/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center">
          <span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></span>
          進行中の作業
          <Badge variant="outline" className="ml-2 text-xs">
            本日の作業として記録されます
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {activeTaskTimers.map(
            ({ taskId, task, project, currentTimerSeconds, totalSeconds, existingWorkSeconds }) =>
              task && (
                <div key={taskId} className="flex items-center justify-between bg-background p-3 rounded-md">
                  <div className="flex-1">
                    <div className="font-medium">{task.projectName}</div>
                    <div className="text-sm text-muted-foreground">{task.processName}</div>
                    {existingWorkSeconds > 0 && (
                      <div className="text-xs text-muted-foreground mt-1">
                        本日の既存作業: {formatSecondsToHM(existingWorkSeconds)} + 現在:{" "}
                        {formatSecondsToHM(currentTimerSeconds)}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end mr-4">
                    <div className="font-mono text-lg">{formatSecondsToHM(totalSeconds)}</div>
                    <div className="text-xs text-muted-foreground">本日の合計時間</div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => onStopTimer(taskId)}>
                    <Pause className="h-4 w-4 mr-1" />
                    停止
                  </Button>
                </div>
              ),
          )}
        </div>
      </CardContent>
    </Card>
  )
}
