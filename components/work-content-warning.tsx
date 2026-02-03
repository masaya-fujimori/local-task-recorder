"use client"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertTriangle } from "lucide-react"
import type { Task } from "@/types/task"

interface WorkContentWarningProps {
  tasks: Task[]
}

export function WorkContentWarning({ tasks }: WorkContentWarningProps) {
  // 作業内容が入力されていないタスクを抽出
  const tasksWithoutContent = tasks
    .filter((task) => {
      const hasWorkTime = (task.hoursWorked || 0) > 0 || (task.minutesWorked || 0) > 0
      const hasNoContent = !task.workDescription || task.workDescription.trim() === ""
      return hasWorkTime && hasNoContent
    })
    .sort((a, b) => b.workDate.localeCompare(a.workDate)) // 新しい日付順
    .slice(0, 5) // 最新5件のみ表示

  if (tasksWithoutContent.length === 0) {
    return null
  }

  return (
    <Alert className="border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-950">
      <AlertTriangle className="h-4 w-4 text-yellow-600" />
      <AlertDescription className="text-yellow-800 dark:text-yellow-200">
        <div className="font-medium mb-2">📝 作業内容が未入力のタスクがあります</div>
        <div className="text-sm space-y-1">
          {tasksWithoutContent.map((task) => {
            const dateObj = new Date(task.workDate)
            const displayDate = `${dateObj.getMonth() + 1}/${dateObj.getDate()}`
            const workTime = `${task.hoursWorked || 0}:${(task.minutesWorked || 0).toString().padStart(2, "0")}`

            return (
              <div key={task.id} className="flex items-center justify-between">
                <span>
                  {displayDate} - {task.projectName}
                </span>
                <span className="text-xs text-yellow-600 dark:text-yellow-400">
                  作業時間: {workTime} | 作業内容未入力
                </span>
              </div>
            )
          })}
        </div>
        <div className="text-xs mt-2 text-yellow-600 dark:text-yellow-400">
          💡 作業内容を入力すると、より詳細な記録が残せます
        </div>
      </AlertDescription>
    </Alert>
  )
}
