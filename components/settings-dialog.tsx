"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import type { UserSettings, ProjectDefaults } from "@/types/settings"
import type { Project } from "@/types/project"
import { getUserSettings, saveUserSettings, getProjectDefaults, saveProjectDefaults } from "@/lib/settings-db"
import { Save } from "lucide-react"

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projects: Project[]
  onSettingsUpdated: () => void
}

export function SettingsDialog({ open, onOpenChange, projects, onSettingsUpdated }: SettingsDialogProps) {
  const [userSettings, setUserSettings] = useState<UserSettings>({
    pcCode: "",
    pcName: "",
    employeeCode: "",
    employeeName: "",
  })

  const [projectDefaults, setProjectDefaults] = useState<Record<string, ProjectDefaults>>({})
  const [selectedProjectId, setSelectedProjectId] = useState<string>("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (open) {
      loadSettings()
    }
  }, [open])

  const loadSettings = async () => {
    setIsLoading(true)
    try {
      // Load user settings
      const userSettingsData = await getUserSettings()
      if (userSettingsData) {
        setUserSettings(userSettingsData)
      }

      // Load project defaults for all projects
      const defaultsData: Record<string, ProjectDefaults> = {}
      for (const project of projects) {
        const defaults = await getProjectDefaults(project.id)
        if (defaults) {
          defaultsData[project.id] = defaults
        } else {
          // Set default values
          defaultsData[project.id] = {
            projectId: project.id,
            regularOvertime: 0,
            nightOvertime: 0,
            holidayOvertime: 0,
            holidayNightOvertime: 0,
            amount: "0",
            workDescription: "",
          }
        }
      }
      setProjectDefaults(defaultsData)

      if (projects.length > 0 && !selectedProjectId) {
        setSelectedProjectId(projects[0].id)
      }
    } catch (error) {
      console.error("Error loading settings:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleUserSettingsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setUserSettings((prev) => ({ ...prev, [name]: value }))
  }

  const handleProjectDefaultsChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    if (!selectedProjectId) return

    setProjectDefaults((prev) => ({
      ...prev,
      [selectedProjectId]: {
        ...prev[selectedProjectId],
        [name]: name.includes("Overtime") ? Number(value) : value,
      },
    }))
  }

  const handleSaveUserSettings = async () => {
    try {
      await saveUserSettings(userSettings)
      onSettingsUpdated()
    } catch (error) {
      console.error("Error saving user settings:", error)
      alert("ユーザー設定の保存中にエラーが発生しました。")
    }
  }

  const handleSaveProjectDefaults = async () => {
    if (!selectedProjectId) return

    try {
      await saveProjectDefaults(projectDefaults[selectedProjectId])
      onSettingsUpdated()
    } catch (error) {
      console.error("Error saving project defaults:", error)
      alert("プロジェクトデフォルト設定の保存中にエラーが発生しました。")
    }
  }

  const handleSaveAllSettings = async () => {
    try {
      setIsLoading(true)

      // Save user settings
      await saveUserSettings(userSettings)

      // Save all project defaults
      for (const projectId of Object.keys(projectDefaults)) {
        await saveProjectDefaults(projectDefaults[projectId])
      }

      onSettingsUpdated()
      onOpenChange(false)
    } catch (error) {
      console.error("Error saving all settings:", error)
      alert("設定の保存中にエラーが発生しました。")
    } finally {
      setIsLoading(false)
    }
  }

  const selectedProject = projects.find((p) => p.id === selectedProjectId)
  const currentDefaults = selectedProjectId ? projectDefaults[selectedProjectId] : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>設定</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="user" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="user">ユーザー設定</TabsTrigger>
            <TabsTrigger value="projects">プロジェクトデフォルト</TabsTrigger>
          </TabsList>

          <TabsContent value="user" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>基本情報</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="pcCode">PCコード</Label>
                    <Input
                      id="pcCode"
                      name="pcCode"
                      value={userSettings.pcCode}
                      onChange={handleUserSettingsChange}
                      placeholder="例: 1911"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="pcName">PC名</Label>
                    <Input
                      id="pcName"
                      name="pcName"
                      value={userSettings.pcName}
                      onChange={handleUserSettingsChange}
                      placeholder="例: SS部"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="employeeCode">従業員コード</Label>
                    <Input
                      id="employeeCode"
                      name="employeeCode"
                      value={userSettings.employeeCode}
                      onChange={handleUserSettingsChange}
                      placeholder="例: 224117"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="employeeName">従業員名</Label>
                    <Input
                      id="employeeName"
                      name="employeeName"
                      value={userSettings.employeeName}
                      onChange={handleUserSettingsChange}
                      placeholder="例: 田中　太郎"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button onClick={handleSaveUserSettings} disabled={isLoading}>
                    <Save className="mr-2 h-4 w-4" />
                    ユーザー設定を保存
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="projects" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>プロジェクト選択</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="projectSelect">プロジェクト</Label>
                  <select
                    id="projectSelect"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                  >
                    <option value="">プロジェクトを選択してください</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.projectName} - {project.processName}
                      </option>
                    ))}
                  </select>
                </div>
              </CardContent>
            </Card>

            {selectedProject && currentDefaults && (
              <Card>
                <CardHeader>
                  <CardTitle>
                    {selectedProject.projectName} - {selectedProject.processName}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="regularOvertime">普通残業（デフォルト）</Label>
                      <Input
                        id="regularOvertime"
                        name="regularOvertime"
                        type="number"
                        min="0"
                        value={currentDefaults.regularOvertime}
                        onChange={handleProjectDefaultsChange}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="nightOvertime">普通深夜（デフォルト）</Label>
                      <Input
                        id="nightOvertime"
                        name="nightOvertime"
                        type="number"
                        min="0"
                        value={currentDefaults.nightOvertime}
                        onChange={handleProjectDefaultsChange}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="holidayOvertime">休日残業（デフォルト）</Label>
                      <Input
                        id="holidayOvertime"
                        name="holidayOvertime"
                        type="number"
                        min="0"
                        value={currentDefaults.holidayOvertime}
                        onChange={handleProjectDefaultsChange}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="holidayNightOvertime">休日深夜（デフォルト）</Label>
                      <Input
                        id="holidayNightOvertime"
                        name="holidayNightOvertime"
                        type="number"
                        min="0"
                        value={currentDefaults.holidayNightOvertime}
                        onChange={handleProjectDefaultsChange}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="amount">金額（デフォルト）</Label>
                    <Input
                      id="amount"
                      name="amount"
                      value={currentDefaults.amount}
                      onChange={handleProjectDefaultsChange}
                      placeholder="例: 0"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="workDescription">作業内容（デフォルト）</Label>
                    <Textarea
                      id="workDescription"
                      name="workDescription"
                      rows={3}
                      value={currentDefaults.workDescription}
                      onChange={handleProjectDefaultsChange}
                      placeholder="例: 開発作業"
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button onClick={handleSaveProjectDefaults} disabled={isLoading}>
                      <Save className="mr-2 h-4 w-4" />
                      このプロジェクトの設定を保存
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            キャンセル
          </Button>
          <Button onClick={handleSaveAllSettings} disabled={isLoading}>
            <Save className="mr-2 h-4 w-4" />
            すべての設定を保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
