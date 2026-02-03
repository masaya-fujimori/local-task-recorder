"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Task } from "@/types/task"
import { formatDate } from "@/lib/date-utils"

interface TaskSummaryProps {
  date: Date
  tasks: Task[]
}

export function TaskSummary({ date, tasks }: TaskSummaryProps) {
  // Calculate total time
  const totalMinutes = tasks.reduce((total, task) => {
    return total + ((task.hoursWorked || 0) * 60 + (task.minutesWorked || 0))
  }, 0)

  const totalHours = Math.floor(totalMinutes / 60)
  const remainingMinutes = totalMinutes % 60

  // Count unique projects
  const uniqueProjects = new Set(tasks.map((task) => task.projectCode))

  return (
    <Card>
      <CardHeader>
        <CardTitle>{formatDate(date)} の概要</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-primary/10 rounded-lg p-4">
            <div className="text-sm font-medium text-muted-foreground">総作業時間</div>
            <div className="text-2xl font-bold mt-1">
              {totalHours}時間 {remainingMinutes}分
            </div>
          </div>

          <div className="bg-primary/10 rounded-lg p-4">
            <div className="text-sm font-medium text-muted-foreground">タスク数</div>
            <div className="text-2xl font-bold mt-1">{tasks.length}</div>
          </div>

          <div className="bg-primary/10 rounded-lg p-4">
            <div className="text-sm font-medium text-muted-foreground">プロジェクト数</div>
            <div className="text-2xl font-bold mt-1">{uniqueProjects.size}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
