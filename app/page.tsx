"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Calendar } from "@/components/ui/calendar"
import { Button } from "@/components/ui/button"
import { Download, Upload, FolderPlus, Settings, Crown } from "lucide-react"
import { TaskDialog } from "@/components/task-dialog"
import { TaskList } from "@/components/task-list"
import { TaskSummary } from "@/components/task-summary"
import { ProjectDialog } from "@/components/project-dialog"
import { ProjectList } from "@/components/project-list"
import { ActiveTimers } from "@/components/active-timers"
import { SettingsDialog } from "@/components/settings-dialog"
import { WorkTimeWarning } from "@/components/work-time-warning"
import { exportToCsv, importFromCsv } from "@/lib/csv-utils"
import { getTodayDate } from "@/lib/timer-utils"
import { getJSTDateString } from "@/lib/date-utils"
import type { Task } from "@/types/task"
import type { Project } from "@/types/project"
import type { TimerSession } from "@/types/timer"
import type { UserInfo } from "@/types/user"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { registerServiceWorker, requestNotificationPermission } from "@/lib/service-worker"
import { initTimerChannel, startTaskTimer, stopTaskTimer, calculateDuration } from "@/lib/timer-service"
import {
  getAllProjects,
  saveProject,
  deleteProject,
  getAllTasks,
  saveTask,
  deleteTask,
  getAllTimerSessions,
  getAllActiveTimers,
  getUserInfo,
  saveUserInfo,
  getTasksByProjectInfo,
  updateTasksProjectInfo,
} from "@/lib/db"
import { getUserSettings, getProjectDefaults } from "@/lib/settings-db"
import { getCurrentMonthRangeJST } from "@/lib/work-time-utils"
import { WorkContentWarning } from "@/components/work-content-warning"

export default function Home() {
  const [date, setDate] = useState<Date | undefined>(new Date())
  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false)
  const [isProjectDialogOpen, setIsProjectDialogOpen] = useState(false)
  const [isSettingsDialogOpen, setIsSettingsDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [activeTab, setActiveTab] = useState("tasks")
  const [isLoading, setIsLoading] = useState(true)

  // Timer state
  const [activeTimers, setActiveTimers] = useState<Record<string, { startTime: number; duration: number }>>({})
  const [timerSessions, setTimerSessions] = useState<TimerSession[]>([])
  const timerUpdateIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const timerChannelRef = useRef<BroadcastChannel | null>(null)

  // User info
  const [userInfo, setUserInfo] = useState<UserInfo>({
    employeeCode: "224117",
    employeeName: "田中　太郎",
  })

  // Initialize app
  useEffect(() => {
    const initApp = async () => {
      setIsLoading(true)
      try {
        // Register service worker
        registerServiceWorker()

        // Request notification permission
        await requestNotificationPermission()

        // Initialize BroadcastChannel for cross-tab communication
        timerChannelRef.current = initTimerChannel()

        // Load data from IndexedDB
        await loadAllData()

        // Set up timer channel message handler
        if (timerChannelRef.current) {
          timerChannelRef.current.onmessage = handleTimerChannelMessage
        }

        // Set up timer update interval
        setupTimerUpdateInterval()
      } catch (error) {
        console.error("Error initializing app:", error)
      } finally {
        setIsLoading(false)
      }
    }

    initApp()

    // Cleanup function
    return () => {
      if (timerUpdateIntervalRef.current) {
        clearInterval(timerUpdateIntervalRef.current)
      }
      if (timerChannelRef.current) {
        timerChannelRef.current.close()
      }
    }
  }, [])

  // Load all data from IndexedDB
  const loadAllData = async () => {
    try {
      // Load projects
      const projectsData = await getAllProjects()
      setProjects(projectsData)

      // Load tasks
      const tasksData = await getAllTasks()
      setTasks(tasksData)

      // Load timer sessions
      const timerSessionsData = await getAllTimerSessions()
      setTimerSessions(timerSessionsData)

      // Load active timers
      const activeTimersData = await getAllActiveTimers()
      const timersObj: Record<string, { startTime: number; duration: number }> = {}
      activeTimersData.forEach((timer) => {
        timersObj[timer.projectId] = {
          startTime: timer.startTime,
          duration: calculateDuration(timer.startTime),
        }
      })
      setActiveTimers(timersObj)

      // Load user info
      const userInfoData = await getUserInfo()
      if (userInfoData) {
        setUserInfo(userInfoData)
      } else {
        // Try to load from user settings
        const userSettings = await getUserSettings()
        if (userSettings) {
          const newUserInfo = {
            employeeCode: userSettings.employeeCode,
            employeeName: userSettings.employeeName,
          }
          setUserInfo(newUserInfo)
          await saveUserInfo(newUserInfo)
        } else {
          // Save default user info if not exists
          await saveUserInfo(userInfo)
        }
      }
    } catch (error) {
      console.error("Error loading data:", error)
    }
  }

  // Set up timer update interval
  const setupTimerUpdateInterval = () => {
    if (timerUpdateIntervalRef.current) {
      clearInterval(timerUpdateIntervalRef.current)
    }

    timerUpdateIntervalRef.current = setInterval(() => {
      setActiveTimers((prev) => {
        const updated = { ...prev }
        let hasActiveTimers = false

        Object.keys(updated).forEach((timerId) => {
          updated[timerId] = {
            ...updated[timerId],
            duration: calculateDuration(updated[timerId].startTime),
          }
          hasActiveTimers = true
        })

        // If no active timers, clear the interval
        if (!hasActiveTimers && timerUpdateIntervalRef.current) {
          clearInterval(timerUpdateIntervalRef.current)
          timerUpdateIntervalRef.current = null
        }

        return updated
      })
    }, 1000)
  }

  // Handle timer channel messages
  const handleTimerChannelMessage = (event: MessageEvent) => {
    const { type, projectId, startTime, taskUpdated } = event.data

    if (type === "TIMER_STARTED" && projectId) {
      setActiveTimers((prev) => ({
        ...prev,
        [projectId]: {
          startTime,
          duration: calculateDuration(startTime),
        },
      }))

      // Ensure timer update interval is running
      setupTimerUpdateInterval()
    } else if (type === "TIMER_STOPPED" && projectId) {
      setActiveTimers((prev) => {
        const updated = { ...prev }
        delete updated[projectId]
        return updated
      })

      // Reload timer sessions and tasks
      loadAllData()

      // Show notification about task update
      if (taskUpdated) {
        console.log("タスクの時間が更新されました")
      }
    }
  }

  const handleDateChange = (date: Date | undefined) => {
    setDate(date)
  }

  const handleEditTask = (task: Task) => {
    setEditingTask(task)
    setIsTaskDialogOpen(true)
  }

  const handleSaveTask = async (task: Task) => {
    try {
      await saveTask(task)

      if (editingTask) {
        // Edit existing task
        setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)))
      } else {
        // Add new task
        setTasks((prev) => [...prev, task])
      }
      setIsTaskDialogOpen(false)
      setEditingTask(null)
    } catch (error) {
      console.error("Error saving task:", error)
      alert("タスクの保存中にエラーが発生しました。")
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    // Check if the task has active timer
    if (activeTimers[taskId]) {
      alert("このタスクは現在タイマー実行中です。先にタイマーを停止してください。")
      return
    }

    try {
      await deleteTask(taskId)
      setTasks((prev) => prev.filter((task) => task.id !== taskId))
    } catch (error) {
      console.error("Error deleting task:", error)
      alert("タスクの削除中にエラーが発生しました。")
    }
  }

  const handleAddProject = () => {
    setEditingProject(null)
    setIsProjectDialogOpen(true)
  }

  const handleEditProject = (project: Project) => {
    setEditingProject(project)
    setIsProjectDialogOpen(true)
  }

  const handleSaveProject = async (project: Project) => {
    try {
      await saveProject(project)

      if (editingProject) {
        // 既存プロジェクトの更新の場合、関連するタスクも更新
        const oldProject = editingProject

        // プロジェクト情報が変更されている場合のみタスク更新
        if (
          oldProject.projectCode !== project.projectCode ||
          oldProject.projectName !== project.projectName ||
          oldProject.processCode !== project.processCode ||
          oldProject.processName !== project.processName ||
          oldProject.processDetailCode !== project.processDetailCode ||
          oldProject.processDetailName !== project.processDetailName
        ) {
          // 古いプロジェクト情報に関連するタスクを検索
          const relatedTasks = await getTasksByProjectInfo(
            oldProject.projectCode,
            oldProject.processCode,
            oldProject.processDetailCode,
          )

          if (relatedTasks.length > 0) {
            // 関連タスクのプロジェクト情報を一括更新
            await updateTasksProjectInfo(relatedTasks, {
              projectCode: project.projectCode,
              projectName: project.projectName,
              processCode: project.processCode,
              processName: project.processName,
              processDetailCode: project.processDetailCode,
              processDetailName: project.processDetailName,
            })

            // ローカルのタスク状態も更新
            setTasks((prev) =>
              prev.map((task) => {
                if (
                  task.projectCode === oldProject.projectCode &&
                  task.processCode === oldProject.processCode &&
                  task.processDetailCode === oldProject.processDetailCode
                ) {
                  return {
                    ...task,
                    projectCode: project.projectCode,
                    projectName: project.projectName,
                    processCode: project.processCode,
                    processName: project.processName,
                    processDetailCode: project.processDetailCode,
                    processDetailName: project.processDetailName,
                  }
                }
                return task
              }),
            )
          }
        }

        // プロジェクト一覧を更新
        setProjects((prev) => prev.map((p) => (p.id === project.id ? project : p)))
      } else {
        // 新規プロジェクトの場合
        setProjects((prev) => [...prev, project])
      }
      setIsProjectDialogOpen(false)
      setEditingProject(null)
    } catch (error) {
      console.error("Error saving project:", error)
      alert("プロジェクトの保存中にエラーが発生しました。")
    }
  }

  const handleDeleteProject = async (projectId: string) => {
    try {
      await deleteProject(projectId)
      setProjects((prev) => prev.filter((project) => project.id !== projectId))
    } catch (error) {
      console.error("Error deleting project:", error)
      alert("プロジェクトの削除中にエラーが発生しました。")
    }
  }

  const handleRegisterProjectFromTask = async (task: Task) => {
    try {
      // Create a new project from task information
      const newProject: Project = {
        id: Date.now().toString(),
        projectCode: task.projectCode,
        projectName: task.projectName,
        processCode: task.processCode,
        processName: task.processName,
        processDetailCode: task.processDetailCode || "",
        processDetailName: task.processDetailName || "",
      }

      await saveProject(newProject)
      setProjects((prev) => [...prev, newProject])
    } catch (error) {
      console.error("Error registering project from task:", error)
      alert("プロジェクトの登録中にエラーが発生しました。")
    }
  }

  const handleAddTaskFromProject = async (project: Project) => {
    try {
      // Get project defaults
      const projectDefaults = await getProjectDefaults(project.id)

      // JST日付を正確に取得
      const taskDate = date ? getJSTDateString(date) : getJSTDateString(new Date())

      // Create new task with project settings
      const newTask: Task = {
        id: Date.now().toString(),
        projectCode: project.projectCode,
        projectName: project.projectName,
        processCode: project.processCode,
        processName: project.processName,
        processDetailCode: project.processDetailCode,
        processDetailName: project.processDetailName,
        workDate: taskDate,
        hoursWorked: 0,
        minutesWorked: 0,
        regularOvertime: projectDefaults?.regularOvertime ?? 0,
        nightOvertime: projectDefaults?.nightOvertime ?? 0,
        holidayOvertime: projectDefaults?.holidayOvertime ?? 0,
        holidayNightOvertime: projectDefaults?.holidayNightOvertime ?? 0,
        amount: projectDefaults?.amount ?? "0",
        workDescription: projectDefaults?.workDescription ?? "",
        timeDisplay: "0:00",
        minutesTotal: 0,
      }

      await saveTask(newTask)
      setTasks((prev) => [...prev, newTask])
    } catch (error) {
      console.error("Error adding task from project:", error)
      alert("タスクの追加中にエラーが発生しました。")
    }
  }

  const handleStartTimer = async (taskId: string) => {
    try {
      // 既存のアクティブタイマーがある場合は停止（ダイアログなし）
      const activeTimerIds = Object.keys(activeTimers)
      if (activeTimerIds.length > 0) {
        // 複数のアクティブタイマーがある場合は全て停止
        for (const activeTaskId of activeTimerIds) {
          if (activeTaskId !== taskId) {
            try {
              const result = await stopTaskTimer(activeTaskId)
              if (result) {
                const { session, task } = result

                // Update local state
                setTimerSessions((prev) => [...prev, session])
                setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)))

                console.log(`既存のタイマーを停止しました: ${task.projectName}`)
              }
            } catch (error) {
              console.error(`Error stopping existing timer for task ${activeTaskId}:`, error)
            }
          }
        }

        // アクティブタイマーの状態をクリア
        setActiveTimers({})
      }

      // 新しいタイマーを開始
      await startTaskTimer(taskId)

      // Update local state
      const now = Date.now()
      setActiveTimers({
        [taskId]: {
          startTime: now,
          duration: 0,
        },
      })

      // Ensure timer update interval is running
      setupTimerUpdateInterval()
    } catch (error) {
      console.error("Error starting timer:", error)
      alert("タイマーの開始中にエラーが発生しました。")
    }
  }

  const handleStopTimer = async (taskId: string) => {
    try {
      const result = await stopTaskTimer(taskId)
      if (result) {
        const { session, task } = result

        // Update local state
        setTimerSessions((prev) => [...prev, session])
        setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)))

        setActiveTimers((prev) => {
          const updated = { ...prev }
          delete updated[taskId]
          return updated
        })

        console.log(`タスクの時間が更新されました: ${task.projectName}`)
      }
    } catch (error) {
      console.error("Error stopping timer:", error)
      alert("タイマーの停止中にエラーが発生しました。")
    }
  }

  const handleUpdateTaskTime = async (taskId: string, hours: number, minutes: number) => {
    try {
      const task = tasks.find((t) => t.id === taskId)
      if (!task) return

      const totalMinutes = hours * 60 + minutes
      const updatedTask: Task = {
        ...task,
        hoursWorked: hours,
        minutesWorked: minutes,
        timeDisplay: `${hours}:${minutes.toString().padStart(2, "0")}`,
        minutesTotal: totalMinutes,
      }

      await saveTask(updatedTask)
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updatedTask : t)))
    } catch (error) {
      console.error("Error updating task time:", error)
      alert("タスクの時間更新中にエラーが発生しました。")
    }
  }

  const handleExportCsv = async () => {
    // 選択されている月のタスクのみをフィルタリング（JSTベース）
    const { startDate, endDate } = getCurrentMonthRangeJST(date)
    const monthlyTasks = tasks.filter((task) => task.workDate >= startDate && task.workDate <= endDate)

    // 月情報をファイル名に含める（JSTベース）
    const selectedMonth = date || new Date()
    const monthStr = `${selectedMonth.getFullYear()}年${selectedMonth.getMonth() + 1}月`

    await exportToCsv(monthlyTasks, monthStr)
  }

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const file = e.target.files[0]
        const importedTasks = await importFromCsv(file)

        // Save imported tasks to IndexedDB
        for (const task of importedTasks) {
          await saveTask(task)
        }

        setTasks((prev) => [...prev, ...importedTasks])
      } catch (error) {
        console.error("Error importing CSV:", error)
        alert("CSVのインポート中にエラーが発生しました。")
      }
    }
  }

  const handleSettingsUpdated = () => {
    // Reload data when settings are updated
    loadAllData()
  }

  // Filter tasks for the selected date
  const selectedDateTasks = tasks.filter((task) => {
    if (!date) return false
    const taskDate = new Date(task.workDate)
    return (
      taskDate.getFullYear() === date.getFullYear() &&
      taskDate.getMonth() === date.getMonth() &&
      taskDate.getDate() === date.getDate()
    )
  })

  // Get dates that have tasks for highlighting in calendar
  const datesWithTasks = tasks.map((task) => new Date(task.workDate))

  // Get today's timer sessions (always use today's date for timer operations)
  const todayDate = getTodayDate()
  const todaySessions = timerSessions.filter((session) => session.date === todayDate)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-lg">読み込み中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 max-w-7xl">
      {/* App Title */}
      <div className="mb-8 text-center">
        <div className="flex items-center justify-center gap-3 mb-2">
          <Crown className="h-8 w-8 text-yellow-500" />
          <h1 className="text-4xl font-bold bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 bg-clip-text text-transparent">
            勤務姫
          </h1>
          <Crown className="h-8 w-8 text-yellow-500" />
        </div>
        <p className="text-lg text-muted-foreground">あなたの作業時間を優雅に管理</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        <div className="w-full md:w-1/3 space-y-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <h2 className="text-xl font-bold mb-4">作業カレンダー</h2>
            <Calendar
              mode="single"
              selected={date}
              onSelect={handleDateChange}
              className="rounded-md border"
              modifiers={{
                booked: datesWithTasks,
              }}
              modifiersStyles={{
                booked: {
                  fontWeight: "bold",
                  backgroundColor: "hsl(var(--primary) / 0.1)",
                  color: "hsl(var(--primary))",
                },
              }}
            />
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <h2 className="text-xl font-bold mb-4">データ管理</h2>
            <div className="flex flex-col gap-2">
              <Button onClick={handleAddProject} className="w-full" variant="secondary">
                <FolderPlus className="mr-2 h-4 w-4" />
                プロジェクト登録
              </Button>
              <Button onClick={() => setIsSettingsDialogOpen(true)} className="w-full" variant="outline">
                <Settings className="mr-2 h-4 w-4" />
                設定
              </Button>
              <Button onClick={handleExportCsv} variant="outline" className="w-full bg-transparent">
                <Download className="mr-2 h-4 w-4" />
                CSVエクスポート
              </Button>
              <div className="relative">
                <input
                  type="file"
                  accept=".csv"
                  id="csv-upload"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={handleImportCsv}
                />
                <Button variant="outline" className="w-full bg-transparent">
                  <Upload className="mr-2 h-4 w-4" />
                  CSVインポート
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="w-full md:w-2/3 space-y-4">
          {/* 作業時間警告メッセージ */}
          <WorkTimeWarning tasks={tasks} />

          {/* 作業内容警告メッセージ */}
          <WorkContentWarning tasks={tasks} />

          {Object.keys(activeTimers).length > 0 && (
            <ActiveTimers
              activeTimers={activeTimers}
              tasks={tasks}
              projects={projects}
              onStopTimer={handleStopTimer}
              timerSessions={timerSessions}
            />
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="tasks">タスク</TabsTrigger>
              <TabsTrigger value="projects">プロジェクト</TabsTrigger>
            </TabsList>

            <TabsContent value="tasks" className="space-y-4">
              {date && (
                <>
                  <TaskSummary date={date} tasks={selectedDateTasks} />
                  <TaskList
                    tasks={selectedDateTasks}
                    projects={projects}
                    selectedDate={date}
                    activeTimers={activeTimers}
                    onEdit={handleEditTask}
                    onDelete={handleDeleteTask}
                    onStartTimer={handleStartTimer}
                    onStopTimer={handleStopTimer}
                    onUpdateTaskTime={handleUpdateTaskTime}
                    onRegisterProjectFromTask={handleRegisterProjectFromTask}
                  />
                </>
              )}
            </TabsContent>

            <TabsContent value="projects" className="space-y-4">
              <ProjectList
                projects={projects}
                selectedDate={date}
                selectedDateTasks={selectedDateTasks}
                allTasks={tasks}
                onEdit={handleEditProject}
                onDelete={handleDeleteProject}
                onAddTask={handleAddTaskFromProject}
                onUpdateTask={handleSaveTask}
                activeTimers={activeTimers}
                timerSessions={timerSessions}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <TaskDialog
        open={isTaskDialogOpen}
        onOpenChange={setIsTaskDialogOpen}
        task={editingTask}
        onSave={handleSaveTask}
        defaultDate={date}
      />

      <ProjectDialog
        open={isProjectDialogOpen}
        onOpenChange={setIsProjectDialogOpen}
        project={editingProject}
        onSave={handleSaveProject}
      />

      <SettingsDialog
        open={isSettingsDialogOpen}
        onOpenChange={setIsSettingsDialogOpen}
        projects={projects}
        onSettingsUpdated={handleSettingsUpdated}
      />
    </div>
  )
}
