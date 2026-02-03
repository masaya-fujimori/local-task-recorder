"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import type { Task } from "@/types/task"
import { formatDateForInput } from "@/lib/date-utils"
import type { Project } from "@/types/project"
import { getProjectDefaults } from "@/lib/settings-db"
import { RefreshCw } from "lucide-react"
import { getAllProjects } from "@/lib/db"

interface TaskDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  task: Task | null
  onSave: (task: Task) => void
  defaultDate?: Date
}

export function TaskDialog({ open, onOpenChange, task, onSave, defaultDate }: TaskDialogProps) {
  const [selectedProjectId, setSelectedProjectId] = useState<string>("")
  const [projects, setProjects] = useState<Project[]>([])
  const [isAutoFilling, setIsAutoFilling] = useState(false)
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
    const loadProjects = async () => {
      try {
        const projectsData = await getAllProjects()
        setProjects(projectsData)
      } catch (error) {
        console.error("Error loading projects:", error)
      }
    }

    if (open) {
      loadProjects()
    }
  }, [open])

  useEffect(() => {
    const initializeFormData = async () => {
      if (task) {
        setFormData({
          ...task,
          workDate: formatDateForInput(new Date(task.workDate)),
        })

        // Find project ID based on task data
        const matchingProject = projects.find(
          (p) => p.projectCode === task.projectCode && p.processCode === task.processCode,
        )
        setSelectedProjectId(matchingProject?.id || "")
      } else {
        // Initialize with default values
        const initialData: Partial<Task> = {
          projectCode: "",
          projectName: "",
          processCode: "",
          processName: "",
          processDetailCode: "",
          processDetailName: "",
          workDate: formatDateForInput(defaultDate || new Date()),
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
        setSelectedProjectId("")
      }
    }

    if (open) {
      initializeFormData()
    }
  }, [task, defaultDate, open, projects])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: Number(value) }))
  }

  const handleProjectChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const projectId = e.target.value
    setSelectedProjectId(projectId)

    if (projectId) {
      setIsAutoFilling(true)
      try {
        const selectedProject = projects.find((p) => p.id === projectId)
        if (selectedProject) {
          // Load project defaults
          const projectDefaults = await getProjectDefaults(projectId)

          setFormData((prev) => ({
            ...prev,
            // Project information
            projectCode: selectedProject.projectCode,
            projectName: selectedProject.projectName,
            processCode: selectedProject.processCode,
            processName: selectedProject.processName,
            processDetailCode: selectedProject.processDetailCode,
            processDetailName: selectedProject.processDetailName,
            // Project defaults if they exist
            regularOvertime: projectDefaults?.regularOvertime ?? 0,
            nightOvertime: projectDefaults?.nightOvertime ?? 0,
            holidayOvertime: projectDefaults?.holidayOvertime ?? 0,
            holidayNightOvertime: projectDefaults?.holidayNightOvertime ?? 0,
            amount: projectDefaults?.amount ?? "0",
            workDescription: projectDefaults?.workDescription ?? "",
          }))
        }
      } catch (error) {
        console.error("Error loading project defaults:", error)
        // Fallback to basic project info without defaults
        const selectedProject = projects.find((p) => p.id === projectId)
        if (selectedProject) {
          setFormData((prev) => ({
            ...prev,
            // Project information
            projectCode: selectedProject.projectCode,
            projectName: selectedProject.projectName,
            processCode: selectedProject.processCode,
            processName: selectedProject.processName,
            processDetailCode: selectedProject.processDetailCode,
            processDetailName: selectedProject.processDetailName,
          }))
        }
      } finally {
        setIsAutoFilling(false)
      }
    }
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

  const selectedProject = projects.find((p) => p.id === selectedProjectId)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{task ? "タスクを編集" : "新規タスク追加"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Project Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">プロジェクト選択</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="projectId">プロジェクト</Label>
                <div className="flex gap-2">
                  <select
                    id="projectId"
                    name="projectId"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={selectedProjectId}
                    onChange={handleProjectChange}
                    required
                  >
                    <option value="">プロジェクトを選択してください</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.projectName} - {project.processName}
                      </option>
                    ))}
                  </select>
                  {isAutoFilling && (
                    <div className="flex items-center">
                      <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />
                    </div>
                  )}
                </div>
                {selectedProject && (
                  <p className="text-sm text-muted-foreground">
                    選択中: {selectedProject.projectCode} - {selectedProject.projectName}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Project Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">プロジェクト情報</CardTitle>
              <CardDescription>プロジェクト情報はプロジェクト設定から自動的に取得されます（編集不可）</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="projectCode">プロジェクトコード</Label>
                  <Input
                    id="projectCode"
                    name="projectCode"
                    value={formData.projectCode}
                    onChange={handleChange}
                    required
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
                    onChange={handleChange}
                    required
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
                    onChange={handleChange}
                    required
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
                    onChange={handleChange}
                    required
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
                    onChange={handleChange}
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
                    onChange={handleChange}
                    disabled
                    className="bg-muted text-muted-foreground"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Work Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">作業詳細</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

                  <div className="grid grid-cols-2 gap-2">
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
                </div>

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
