"use client"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Coffee } from "lucide-react"
import type { Task } from "@/types/task"
import { formatSecondsToHM } from "@/lib/work-time-utils"

interface WorkTimeWarningProps {
  tasks: Task[]
}

export function WorkTimeWarning({ tasks }: WorkTimeWarningProps) {
  // タスクが存在する日付ごとの作業時間を計算
  const dailyWorkTime: Record<string, number> = {}

  tasks.forEach((task) => {
    const date = task.workDate
    const totalMinutes = (task.hoursWorked || 0) * 60 + (task.minutesWorked || 0)

    if (!dailyWorkTime[date]) {
      dailyWorkTime[date] = 0
    }
    dailyWorkTime[date] += totalMinutes
  })

  // 7時間30分（450分）未満の日を抽出
  const insufficientDays = Object.entries(dailyWorkTime)
    .filter(([date, minutes]) => minutes > 0 && minutes < 450) // 作業時間があるが450分未満
    .sort(([a], [b]) => b.localeCompare(a)) // 新しい日付順
    .slice(0, 5) // 最新5日分のみ表示

  if (insufficientDays.length === 0) {
    return null
  }

  return (
    <Alert className="border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950">
      <Coffee className="h-4 w-4 text-orange-600" />
      <AlertDescription className="text-orange-800 dark:text-orange-200">
        <div className="font-medium mb-2">⏰ 作業時間が少し足りないかも？</div>
        <div className="text-sm space-y-1">
          {insufficientDays.map(([date, minutes]) => {
            const dateObj = new Date(date)
            const displayDate = `${dateObj.getMonth() + 1}/${dateObj.getDate()}`
            const workTimeDisplay = formatSecondsToHM(minutes * 60)
            const shortfall = formatSecondsToHM((450 - minutes) * 60)

            return (
              <div key={date} className="flex items-center justify-between">
                <span>
                  {displayDate}の作業時間: {workTimeDisplay}
                </span>
                <span className="text-xs text-orange-600 dark:text-orange-400">あと{shortfall}で7:30達成！</span>
              </div>
            )
          })}
        </div>
        <div className="text-xs mt-2 text-orange-600 dark:text-orange-400">
          💪 お疲れさまです！無理せず頑張りましょう
        </div>
      </AlertDescription>
    </Alert>
  )
}
