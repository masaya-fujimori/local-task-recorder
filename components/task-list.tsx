"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Edit, Trash2, Timer, Play, Pause, Check, X, FolderPlus, AlertTriangle } from "lucide-react"
import type { Task } from "@/types/task"
import type { Project } from "@/types/project"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface TaskListProps {
  tasks: Task[]
  projects: Project[]
  selectedDate: Date | undefined
  activeTimers: Record<string, { startTime: number; duration: number }>
  onEdit: (task: Task) => void
  onDelete: (taskId: string) => void
  onStartTimer: (taskId: string) => void
  onStopTimer: (taskId: string) => void
  onUpdateTaskTime: (taskId: string, hours: number, minutes: number) => void
  onRegisterProjectFromTask: (task: Task) => void
}

export function TaskList({
  tasks,
  projects,
  selectedDate,
  activeTimers,
  onEdit,
  onDelete,
  onStartTimer,
  onStopTimer,
  onUpdateTaskTime,
  onRegisterProjectFromTask,
}: TaskListProps) {
  const [editingTime, setEditingTime] = useState<{ taskId: string; hours: number; minutes: number } | null>(null)

  const isToday = selectedDate && selectedDate.toDateString() === new Date().toDateString()

  // Check if a task's project is registered
  const isProjectRegistered = (task: Task): boolean => {
    return projects.some(
      (p) =>
        p.projectCode === task.projectCode &&
        p.processCode === task.processCode &&
        p.processDetailCode === task.processDetailCode,
    )
  }

  // Get tasks with unregistered projects
  const unregisteredProjectTasks = tasks.filter((task) => !isProjectRegistered(task))

  // Get unique unregistered projects from tasks
  const getUniqueUnregisteredProjects = () => {
    const unique = new Map<
      string,
      { projectCode: string; projectName: string; processCode: string; processName: string; task: Task }
    >()
    for (const task of unregisteredProjectTasks) {
      const key = `${task.projectCode}-${task.processCode}-${task.processDetailCode}`
      if (!unique.has(key)) {
        unique.set(key, {
          projectCode: task.projectCode,
          projectName: task.projectName,
          processCode: task.processCode,
          processName: task.processName,
          task,
        })
      }
    }
    return Array.from(unique.values())
  }

  const uniqueUnregisteredProjects = getUniqueUnregisteredProjects()

  const handleStartTimeEdit = (task: Task) => {
    setEditingTime({
      taskId: task.id,
      hours: task.hoursWorked || 0,
      minutes: task.minutesWorked || 0,
    })
  }

  const handleSaveTimeEdit = () => {
    if (editingTime) {
      onUpdateTaskTime(editingTime.taskId, editingTime.hours, editingTime.minutes)
      setEditingTime(null)
    }
  }

  const handleCancelTimeEdit = () => {
    setEditingTime(null)
  }

  const handleTimeChange = (field: "hours" | "minutes", value: string) => {
    if (editingTime) {
      const numValue = Math.max(0, Number.parseInt(value) || 0)
      const maxValue = field === "minutes" ? 59 : 999
      const clampedValue = Math.min(numValue, maxValue)

      setEditingTime({
        ...editingTime,
        [field]: clampedValue,
      })
    }
  }

  if (tasks.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>タスク一覧</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground py-8">
            この日付のタスクはありません。プロジェクト一覧から「タスク追加」ボタンでタスクを追加してください。
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>タスク一覧</CardTitle>
        {isToday && <div className="text-sm text-muted-foreground">本日のタスクではタイマー機能を使用できます</div>}
      </CardHeader>
      <CardContent>
        {/* Unregistered projects warning */}
        {uniqueUnregisteredProjects.length > 0 && (
          <Alert className="mb-4 border-amber-500 bg-amber-50 dark:bg-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <AlertDescription>
              <div className="ml-2">
                <p className="font-medium text-amber-800 dark:text-amber-200 mb-2">
                  プロジェクト未登録のタスクがあります
                </p>
                <p className="text-sm text-amber-700 dark:text-amber-300 mb-3">
                  以下のプロジェクトを登録すると、プロジェクト一覧から管理できるようになります。
                </p>
                <div className="space-y-2">
                  {uniqueUnregisteredProjects.map((item) => (
                    <div
                      key={`${item.projectCode}-${item.processCode}`}
                      className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-md p-2 border border-amber-200 dark:border-amber-700"
                    >
                      <div className="flex-1">
                        <span className="font-medium text-sm">{item.projectName}</span>
                        <span className="text-xs text-muted-foreground ml-2">({item.projectCode})</span>
                        {item.processName && (
                          <span className="text-xs text-muted-foreground ml-2">/ {item.processName}</span>
                        )}
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onRegisterProjectFromTask(item.task)}
                        className="ml-2 bg-transparent"
                      >
                        <FolderPlus className="h-3 w-3 mr-1" />
                        登録
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>プロジェクト</TableHead>
                <TableHead>工程</TableHead>
                <TableHead>時間</TableHead>
                <TableHead>作業内容</TableHead>
                <TableHead className="w-[140px]">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task) => {
                // Check if this task was created by timer (basic check for timer-related content)
                const isTimerTask =
                  task.workDescription === "タイマーによる作業記録" || task.workDescription?.includes("タイマー記録")

                const isActiveTimer = !!activeTimers[task.id]
                const isEditingThisTime = editingTime?.taskId === task.id
                const isUnregistered = !isProjectRegistered(task)

                return (
                  <TableRow key={task.id} className={isUnregistered ? "bg-amber-50/50 dark:bg-amber-950/20" : ""}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div>
                          <div className="font-medium">{task.projectName}</div>
                          <div className="text-xs text-muted-foreground">{task.projectCode}</div>
                        </div>
                        {isUnregistered && (
                          <Badge variant="outline" className="text-xs border-amber-500 text-amber-600">
                            未登録
                          </Badge>
                        )}
                        {isTimerTask && (
                          <Badge variant="secondary" className="text-xs">
                            <Timer className="h-3 w-3 mr-1" />
                            タイマー
                          </Badge>
                        )}
                        {isActiveTimer && (
                          <Badge variant="default" className="text-xs">
                            実行中
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>{task.processName}</div>
                      {task.processDetailName && (
                        <div className="text-xs text-muted-foreground">{task.processDetailName}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      {isEditingThisTime ? (
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            min="0"
                            max="999"
                            value={editingTime.hours}
                            onChange={(e) => handleTimeChange("hours", e.target.value)}
                            className="w-16 h-8 text-center"
                          />
                          <span className="text-sm">:</span>
                          <Input
                            type="number"
                            min="0"
                            max="59"
                            value={editingTime.minutes}
                            onChange={(e) => handleTimeChange("minutes", e.target.value)}
                            className="w-16 h-8 text-center"
                          />
                          <Button size="sm" variant="ghost" onClick={handleSaveTimeEdit} className="h-8 w-8 p-0">
                            <Check className="h-4 w-4 text-green-600" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={handleCancelTimeEdit} className="h-8 w-8 p-0">
                            <X className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="font-mono">
                            {task.hoursWorked}:{task.minutesWorked.toString().padStart(2, "0")}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleStartTimeEdit(task)}
                            className="h-6 px-2 text-xs"
                          >
                            <Edit className="h-3 w-3 mr-1" />
                            編集
                          </Button>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[200px]">
                      <div className="truncate" title={task.workDescription}>
                        {task.workDescription || "作業内容なし"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-1">
                        {isToday && (
                          <>
                            {isActiveTimer ? (
                              <Button size="sm" variant="destructive" onClick={() => onStopTimer(task.id)}>
                                <Pause className="h-3 w-3 mr-1" />
                                停止
                              </Button>
                            ) : (
                              <Button size="sm" variant="default" onClick={() => onStartTimer(task.id)}>
                                <Play className="h-3 w-3 mr-1" />
                                開始
                              </Button>
                            )}
                          </>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => onEdit(task)}>
                          <Edit className="h-4 w-4" />
                          <span className="sr-only">編集</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => onDelete(task.id)}>
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">削除</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
