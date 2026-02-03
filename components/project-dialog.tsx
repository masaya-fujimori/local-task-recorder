"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Project } from "@/types/project"
import { getUserSettings } from "@/lib/settings-db"
import type { UserSettings } from "@/types/settings"
import { AlertTriangle } from "lucide-react"
import { getTasksByProjectInfo } from "@/lib/db"

interface ProjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: Project | null
  onSave: (project: Project) => void
}

export function ProjectDialog({ open, onOpenChange, project, onSave }: ProjectDialogProps) {
  const [userSettings, setUserSettings] = useState<UserSettings | null>(null)
  const [formData, setFormData] = useState<Partial<Project>>({
    projectCode: "",
    projectName: "",
    processCode: "",
    processName: "",
    processDetailCode: "",
    processDetailName: "",
  })

  const [showUpdateConfirm, setShowUpdateConfirm] = useState(false)
  const [pendingProject, setPendingProject] = useState<Project | null>(null)
  const [relatedTasksCount, setRelatedTasksCount] = useState(0)

  // Load user settings when dialog opens
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const settings = await getUserSettings()
        setUserSettings(settings)
      } catch (error) {
        console.error("Error loading user settings:", error)
      }
    }

    if (open) {
      loadSettings()
    }
  }, [open])

  // Initialize form data when project changes
  useEffect(() => {
    if (project) {
      // Editing existing project
      setFormData({ ...project })
    } else {
      // Creating new project
      setFormData({
        projectCode: "",
        projectName: "",
        processCode: "",
        processName: "",
        processDetailCode: "",
        processDetailName: "",
      })
    }
  }, [project, open])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const newProject = {
      id: project?.id || Date.now().toString(),
      ...(formData as Project),
    }

    // 既存プロジェクトの場合、関連タスクの確認
    if (project) {
      try {
        const relatedTasks = await getTasksByProjectInfo(
          project.projectCode,
          project.processCode,
          project.processDetailCode,
        )

        if (relatedTasks.length > 0) {
          setRelatedTasksCount(relatedTasks.length)
          setPendingProject(newProject)
          setShowUpdateConfirm(true)
          return
        }
      } catch (error) {
        console.error("Error checking related tasks:", error)
      }
    }

    // 関連タスクがない場合は直接保存
    onSave(newProject)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{project ? "プロジェクト編集" : "プロジェクト登録"}</DialogTitle>
          {project && (
            <div className="mt-2 p-3 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-md">
              <p className="text-sm text-amber-800 dark:text-amber-300 font-medium">⚠️ 注意: プロジェクト情報の変更</p>
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                プロジェクトコード、プロジェクト名、工程情報を変更すると、このプロジェクトに関連する全てのタスクにも変更が反映されます。
              </p>
            </div>
          )}
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-2">
              <Label htmlFor="projectCode">プロジェクトコード</Label>
              <Input
                id="projectCode"
                name="projectCode"
                value={formData.projectCode}
                onChange={handleChange}
                required
                placeholder="例: 199SSX2520"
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
                placeholder="例: SS部 20%ルールPJ【2025年】"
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
                placeholder="例: 9999"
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
                placeholder="例: 部内活動・２０％ルール"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="processDetailCode">工程詳細コード</Label>
              <Input
                id="processDetailCode"
                name="processDetailCode"
                value={formData.processDetailCode}
                onChange={handleChange}
                placeholder="例: 000000（任意）"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="processDetailName">工程詳細名</Label>
              <Input
                id="processDetailName"
                name="processDetailName"
                value={formData.processDetailName}
                onChange={handleChange}
                placeholder="例: 構築作業（任意）"
              />
            </div>
          </div>

          {showUpdateConfirm && (
            <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-md">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-medium text-amber-800 dark:text-amber-300">関連タスクの一括更新</h4>
                  <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                    このプロジェクトに関連する {relatedTasksCount} 件のタスクが見つかりました。
                    プロジェクト情報を変更すると、これらのタスクも自動的に更新されます。
                  </p>
                  <div className="flex space-x-2 mt-3">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        if (pendingProject) {
                          onSave(pendingProject)
                          setShowUpdateConfirm(false)
                          setPendingProject(null)
                        }
                      }}
                    >
                      更新する
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setShowUpdateConfirm(false)
                        setPendingProject(null)
                      }}
                    >
                      キャンセル
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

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
