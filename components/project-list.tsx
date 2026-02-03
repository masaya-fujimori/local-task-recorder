"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Edit, Trash2, Plus, Clock, Info } from "lucide-react"
import type { Project } from "@/types/project"
import type { TimerSession } from "@/types/timer"
import type { Task } from "@/types/task"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { WorkTimeEditDialog } from "@/components/work-time-edit-dialog"
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog"
import {
  calculateProjectWorkTime,
  calculateProjectWorkTimeForPeriod,
  getProjectKeyFromProject,
  formatSecondsToHM,
  getCurrentMonthRange,
} from "@/lib/work-time-utils"

interface ProjectListProps {
  projects: Project[]
  selectedDate: Date | undefined
  selectedDateTasks: Task[]
  allTasks: Task[]
  timerSessions: TimerSession[]
  onEdit: (project: Project) => void
  onDelete: (projectId: string) => void
  onAddTask: (project: Project) => void
  onUpdateTask: (task: Task) => void
  activeTimers: Record<string, { startTime: number; duration: number }>
}

export function ProjectList({
  projects,
  selectedDate,
  selectedDateTasks,
  allTasks,
  timerSessions,
  onEdit,
  onDelete,
  onAddTask,
  onUpdateTask,
  activeTimers,
}: ProjectListProps) {
  const [editingWorkTime, setEditingWorkTime] = useState<{ project: Project; task: Task | null } | null>(null)
  const [deletingProject, setDeletingProject] = useState<Project | null>(null)

  const selectedDateStr = selectedDate ? selectedDate.toISOString().split("T")[0] : ""

  // 選択日の作業時間を計算（編集ダイアログ用）
  const selectedDateWorkTime = selectedDate
    ? calculateProjectWorkTime(selectedDateTasks, timerSessions, projects, selectedDateStr, false, {})
    : {}

  // 選択された月の作業時間を計算（表示用）
  const { startDate: monthStartDate, endDate: monthEndDate } = getCurrentMonthRange(selectedDate)
  const selectedMonthWorkTime = calculateProjectWorkTimeForPeriod(
    allTasks,
    timerSessions,
    projects,
    monthStartDate,
    monthEndDate,
    true, // アクティブタイマーを含める（選択日が今日の場合のみ有効）
    activeTimers,
  )

  const handleEditWorkTime = (project: Project) => {
    const projectKey = getProjectKeyFromProject(project)
    const workData = selectedDateWorkTime[projectKey]

    // 既存タスクがある場合は最初のタスクを編集対象とする
    const existingTask = workData?.tasks.length > 0 ? workData.tasks[0] : null

    setEditingWorkTime({ project, task: existingTask })
  }

  const handleSaveWorkTime = (updatedTask: Task) => {
    onUpdateTask(updatedTask)
    setEditingWorkTime(null)
  }

  const handleAddTaskForProject = (project: Project) => {
    onAddTask(project)
  }

  const handleDeleteClick = (project: Project) => {
    setDeletingProject(project)
  }

  const handleDeleteConfirm = () => {
    if (deletingProject) {
      onDelete(deletingProject.id)
      setDeletingProject(null)
    }
  }

  const handleDeleteCancel = () => {
    setDeletingProject(null)
  }

  if (projects.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>プロジェクト一覧</CardTitle>
          <CardDescription>登録されたプロジェクトがありません</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground py-8">
            「プロジェクト登録」ボタンからプロジェクトを追加してください。
          </p>
        </CardContent>
      </Card>
    )
  }

  const selectedDateDisplayStr = selectedDate
    ? `${selectedDate.getFullYear()}年${selectedDate.getMonth() + 1}月${selectedDate.getDate()}日`
    : "日付未選択"

  const selectedMonthDisplayStr = selectedDate
    ? `${selectedDate.getFullYear()}年${selectedDate.getMonth() + 1}月`
    : `${new Date().getFullYear()}年${new Date().getMonth() + 1}月`

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>プロジェクト一覧</CardTitle>
          <CardDescription>
            登録済みプロジェクト - {selectedMonthDisplayStr}の作業時間
            <Badge variant="outline" className="ml-2">
              <Info className="h-3 w-3 mr-1" />
              プロジェクトを選択してタスクを追加できます
            </Badge>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>プロジェクト</TableHead>
                  <TableHead>工程</TableHead>
                  <TableHead>選択月の作業時間</TableHead>
                  <TableHead className="w-[180px]">タスク操作</TableHead>
                  <TableHead className="w-[120px]">プロジェクト操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => {
                  const projectKey = getProjectKeyFromProject(project)

                  // 選択日の作業時間（編集ボタン表示用）
                  const selectedDateWorkData = selectedDateWorkTime[projectKey]
                  const hasSelectedDateWork = selectedDateWorkData && selectedDateWorkData.totalSeconds > 0

                  // 選択された月の作業時間（表示用）
                  const selectedMonthWorkData = selectedMonthWorkTime[projectKey]
                  const selectedMonthSeconds = selectedMonthWorkData?.totalSeconds || 0

                  return (
                    <TableRow key={project.id}>
                      <TableCell>
                        <div className="font-medium">{project.projectName}</div>
                        <div className="text-xs text-muted-foreground">{project.projectCode}</div>
                      </TableCell>
                      <TableCell>
                        <div>{project.processName}</div>
                        {project.processDetailName && (
                          <div className="text-xs text-muted-foreground">{project.processDetailName}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="font-mono">{formatSecondsToHM(selectedMonthSeconds)}</span>
                          {hasSelectedDateWork && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditWorkTime(project)}
                              className="h-6 px-2 text-xs"
                            >
                              <Edit className="h-3 w-3 mr-1" />
                              {selectedDateDisplayStr}編集
                            </Button>
                          )}
                        </div>
                        {selectedMonthWorkData && (
                          <div className="text-xs text-muted-foreground mt-1">
                            タスク: {selectedMonthWorkData.tasks.length}件, セッション:{" "}
                            {selectedMonthWorkData.sessions.length}件
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="default"
                          size="sm"
                          className="w-full"
                          onClick={() => handleAddTaskForProject(project)}
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          タスク追加
                        </Button>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-1">
                          <Button variant="ghost" size="icon" onClick={() => onEdit(project)}>
                            <Edit className="h-4 w-4" />
                            <span className="sr-only">編集</span>
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(project)}>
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

      {editingWorkTime && (
        <WorkTimeEditDialog
          open={!!editingWorkTime}
          onOpenChange={(open) => !open && setEditingWorkTime(null)}
          project={editingWorkTime.project}
          task={editingWorkTime.task}
          selectedDate={selectedDate}
          onSave={handleSaveWorkTime}
        />
      )}

      <DeleteConfirmationDialog
        open={!!deletingProject}
        onOpenChange={(open) => !open && handleDeleteCancel()}
        project={deletingProject}
        onConfirm={handleDeleteConfirm}
      />
    </>
  )
}
