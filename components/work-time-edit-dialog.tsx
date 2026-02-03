"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import type { Project } from "@/types/project"
import type { Task } from "@/types/task"
import { formatDateForInput } from "@/lib/date-utils"
import { getProjectDefaults } from "@/lib/settings-db"

interface WorkTimeEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: Project
  task: Task | null
  selectedDate: Date | undefined
  onSave: (task: Task) => void
}

export function WorkTimeEditDialog({
  open,
  onOpenChange,
  project,
  task,
  selectedDate,
  onSave,
}: WorkTimeEditDialogProps) {
  const [formData, setFormData] = useState<Partial<Task>>({
    projectCode: "",
    projectName: "",
    processCode: "",
    processName: "",
    processDetailCode: "",
    processDetailName: "",
    workDate: formatDateForInput(new Date()),
    hoursWorked: 0,
    minutesWorked: 0,
    regularOvertime: 0,
    nightOvertime: 0,
    holidayOvertime: 0,
    holidayNightOvertime: 0,
    amount: "0",
    workDescription: "",
  })

  useEffect(() => {
    const initializeFormData = async () => {
      if (task) {
        // Edit existing task
        setFormData({
          ...task,
          workDate: formatDateForInput(new Date(task.workDate)),
        })
      } else {
        // Create new task with project settings
        try {
          const projectDefaults = await getProjectDefaults(project.id)

          const initialData: Partial<Task> = {
            projectCode: project.projectCode,
            projectName: project.projectName,
            processCode: project.processCode,
            processName: project.processName,
            processDetailCode: project.processDetailCode,
            processDetailName: project.processDetailName,
            workDate: formatDateForInput(selectedDate || new Date()),
            hoursWorked: 0,
            minutesWorked: 0,
            regularOvertime: projectDefaults?.regularOvertime ?? 0,
            nightOvertime: projectDefaults?.nightOvertime ?? 0,
            holidayOvertime: projectDefaults?.holidayOvertime ?? 0,
            holidayNightOvertime: projectDefaults?.holidayNightOvertime ?? 0,
            amount: projectDefaults?.amount ?? "0",
            workDescription: projectDefaults?.workDescription ?? "",
          }

          setFormData(initialData)
        } catch (error) {
          console.error("Error loading project defaults:", error)
          // Fallback without defaults
          const initialData: Partial<Task> = {
            projectCode: project.projectCode,
            projectName: project.projectName,
            processCode: project.processCode,
            processName: project.processName,
            processDetailCode: project.processDetailCode,
            processDetailName: project.processDetailName,
            workDate: formatDateForInput(selectedDate || new Date()),
            hoursWorked: 0,
            minutesWorked: 0,
            regularOvertime: 0,
            nightOvertime: 0,
            holidayOvertime: 0,
            holidayNightOvertime: 0,
            amount: "0",
            workDescription: "",
          }

          setFormData(initialData)
        }
      }
    }

    if (open) {
      initializeFormData()
    }
  }, [task, project, selectedDate, open])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: Number(value) }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Calculate total minutes for display
    const totalMinutes = (formData.hoursWorked || 0) * 60 + (formData.minutesWorked || 0)
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60

    onSave({
      id: task?.id || Date.now().toString(),
      ...(formData as Task),
      timeDisplay: `${hours}:${minutes.toString().padStart(2, "0")}`,
      minutesTotal: totalMinutes,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {task ? "作業時間を編集" : "作業時間を追加"} - {project.projectName}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Work Time */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">作業時間</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="workDate">作業日</Label>
                  <Input
                    id="workDate"
                    name="workDate"
                    type="date"
                    value={formData.workDate}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="hoursWorked">実績時間 (時)</Label>
                  <Input
                    id="hoursWorked"
                    name="hoursWorked"
                    type="number"
                    min="0"
                    value={formData.hoursWorked}
                    onChange={handleNumberChange}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="minutesWorked">実績時間 (分)</Label>
                  <Input
                    id="minutesWorked"
                    name="minutesWorked"
                    type="number"
                    min="0"
                    max="59"
                    value={formData.minutesWorked}
                    onChange={handleNumberChange}
                    required
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Project Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">プロジェクト情報</CardTitle>
              <CardDescription>プロジェクト設定から自動取得（編集不可）</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="projectCode">プロジェクトコード</Label>
                  <Input
                    id="projectCode"
                    name="projectCode"
                    value={formData.projectCode}
                    disabled
                    className="bg-muted text-muted-foreground"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="projectName">プロジェクト名</Label>
                  <Input
                    id="projectName"
                    name="projectName"
                    value={formData.projectName}
                    disabled
                    className="bg-muted text-muted-foreground"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="processCode">工程コード</Label>
                  <Input
                    id="processCode"
                    name="processCode"
                    value={formData.processCode}
                    disabled
                    className="bg-muted text-muted-foreground"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="processName">工程名</Label>
                  <Input
                    id="processName"
                    name="processName"
                    value={formData.processName}
                    disabled
                    className="bg-muted text-muted-foreground"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="processDetailCode">工程詳細コード</Label>
                  <Input
                    id="processDetailCode"
                    name="processDetailCode"
                    value={formData.processDetailCode}
                    disabled
                    className="bg-muted text-muted-foreground"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="processDetailName">工程詳細名</Label>
                  <Input
                    id="processDetailName"
                    name="processDetailName"
                    value={formData.processDetailName}
                    disabled
                    className="bg-muted text-muted-foreground"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Additional Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">詳細情報</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="regularOvertime">普通残業</Label>
                    <Input
                      id="regularOvertime"
                      name="regularOvertime"
                      type="number"
                      min="0"
                      value={formData.regularOvertime}
                      onChange={handleNumberChange}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="nightOvertime">普通深夜</Label>
                    <Input
                      id="nightOvertime"
                      name="nightOvertime"
                      type="number"
                      min="0"
                      value={formData.nightOvertime}
                      onChange={handleNumberChange}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="holidayOvertime">休日残業</Label>
                    <Input
                      id="holidayOvertime"
                      name="holidayOvertime"
                      type="number"
                      min="0"
                      value={formData.holidayOvertime}
                      onChange={handleNumberChange}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="holidayNightOvertime">休日深夜</Label>
                    <Input
                      id="holidayNightOvertime"
                      name="holidayNightOvertime"
                      type="number"
                      min="0"
                      value={formData.holidayNightOvertime}
                      onChange={handleNumberChange}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="amount">金額</Label>
                  <Input id="amount" name="amount" value={formData.amount} onChange={handleChange} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="workDescription">作業内容</Label>
                  <Textarea
                    id="workDescription"
                    name="workDescription"
                    rows={3}
                    value={formData.workDescription}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              キャンセル
            </Button>
            <Button type="submit">保存</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
