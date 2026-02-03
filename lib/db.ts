// IndexedDB のセットアップと操作を行うユーティリティ

import type { Project } from "@/types/project"
import type { Task } from "@/types/task"
import type { TimerSession } from "@/types/timer"
import type { UserInfo } from "@/types/user"

const DB_NAME = "task-tracker-db"
const DB_VERSION = 1

// データベースのストア名
export const STORES = {
  PROJECTS: "projects",
  TASKS: "tasks",
  TIMER_SESSIONS: "timerSessions",
  ACTIVE_TIMERS: "activeTimers",
  USER_INFO: "userInfo",
  USER_SETTINGS: "userSettings",
  PROJECT_DEFAULTS: "projectDefaults",
}

// データベース接続を開く
export function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onerror = () => {
      reject(new Error("Failed to open database"))
    }

    request.onsuccess = (event) => {
      const db = (event.target as IDBOpenDBRequest).result
      resolve(db)
    }

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result

      // プロジェクトストア
      if (!db.objectStoreNames.contains(STORES.PROJECTS)) {
        const projectStore = db.createObjectStore(STORES.PROJECTS, { keyPath: "id" })
        projectStore.createIndex("projectCode", "projectCode", { unique: false })
      }

      // タスクストア
      if (!db.objectStoreNames.contains(STORES.TASKS)) {
        const taskStore = db.createObjectStore(STORES.TASKS, { keyPath: "id" })
        taskStore.createIndex("workDate", "workDate", { unique: false })
      }

      // タイマーセッションストア
      if (!db.objectStoreNames.contains(STORES.TIMER_SESSIONS)) {
        const timerSessionStore = db.createObjectStore(STORES.TIMER_SESSIONS, { keyPath: "id" })
        timerSessionStore.createIndex("date", "date", { unique: false })
        timerSessionStore.createIndex("projectId", "projectId", { unique: false })
      }

      // アクティブタイマーストア
      if (!db.objectStoreNames.contains(STORES.ACTIVE_TIMERS)) {
        db.createObjectStore(STORES.ACTIVE_TIMERS, { keyPath: "projectId" })
      }

      // ユーザー情報ストア
      if (!db.objectStoreNames.contains(STORES.USER_INFO)) {
        db.createObjectStore(STORES.USER_INFO, { keyPath: "id" })
      }

      // ユーザー設定ストア
      if (!db.objectStoreNames.contains(STORES.USER_SETTINGS)) {
        db.createObjectStore(STORES.USER_SETTINGS, { keyPath: "id" })
      }

      // プロジェクトデフォルト設定ストア
      if (!db.objectStoreNames.contains(STORES.PROJECT_DEFAULTS)) {
        const projectDefaultsStore = db.createObjectStore(STORES.PROJECT_DEFAULTS, { keyPath: "id" })
        projectDefaultsStore.createIndex("projectId", "projectId", { unique: false })
      }
    }
  })
}

// データを保存する汎用関数
export async function saveData<T>(storeName: string, data: T): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite")
    const store = transaction.objectStore(storeName)
    const request = store.put(data)

    request.onsuccess = () => {
      resolve()
    }

    request.onerror = () => {
      reject(new Error(`Failed to save data to ${storeName}`))
    }

    transaction.oncomplete = () => {
      db.close()
    }
  })
}

// データを取得する汎用関数
export async function getData<T>(storeName: string, key: string | number): Promise<T | null> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readonly")
    const store = transaction.objectStore(storeName)
    const request = store.get(key)

    request.onsuccess = () => {
      resolve(request.result || null)
    }

    request.onerror = () => {
      reject(new Error(`Failed to get data from ${storeName}`))
    }

    transaction.oncomplete = () => {
      db.close()
    }
  })
}

// すべてのデータを取得する汎用関数
export async function getAllData<T>(storeName: string): Promise<T[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readonly")
    const store = transaction.objectStore(storeName)
    const request = store.getAll()

    request.onsuccess = () => {
      resolve(request.result || [])
    }

    request.onerror = () => {
      reject(new Error(`Failed to get all data from ${storeName}`))
    }

    transaction.oncomplete = () => {
      db.close()
    }
  })
}

// データを削除する汎用関数
export async function deleteData(storeName: string, key: string | number): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite")
    const store = transaction.objectStore(storeName)
    const request = store.delete(key)

    request.onsuccess = () => {
      resolve()
    }

    request.onerror = () => {
      reject(new Error(`Failed to delete data from ${storeName}`))
    }

    transaction.oncomplete = () => {
      db.close()
    }
  })
}

// インデックスを使ってデータを取得する関数
export async function getDataByIndex<T>(storeName: string, indexName: string, value: string | number): Promise<T[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readonly")
    const store = transaction.objectStore(storeName)
    const index = store.index(indexName)
    const request = index.getAll(value)

    request.onsuccess = () => {
      resolve(request.result || [])
    }

    request.onerror = () => {
      reject(new Error(`Failed to get data by index from ${storeName}`))
    }

    transaction.oncomplete = () => {
      db.close()
    }
  })
}

// プロジェクト関連の操作
export async function saveProject(project: Project): Promise<void> {
  return saveData(STORES.PROJECTS, project)
}

export async function getAllProjects(): Promise<Project[]> {
  return getAllData<Project>(STORES.PROJECTS)
}

export async function deleteProject(id: string): Promise<void> {
  return deleteData(STORES.PROJECTS, id)
}

// タスク関連の操作
export async function saveTask(task: Task): Promise<void> {
  return saveData(STORES.TASKS, task)
}

export async function getAllTasks(): Promise<Task[]> {
  return getAllData<Task>(STORES.TASKS)
}

export async function getTasksByDate(date: string): Promise<Task[]> {
  return getDataByIndex<Task>(STORES.TASKS, "workDate", date)
}

export async function deleteTask(id: string): Promise<void> {
  return deleteData(STORES.TASKS, id)
}

// プロジェクトIDに基づいてタスクを検索する関数
export async function getTasksByProjectInfo(
  projectCode: string,
  processCode: string,
  processDetailCode = "",
): Promise<Task[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORES.TASKS, "readonly")
    const store = transaction.objectStore(STORES.TASKS)
    const request = store.getAll()

    request.onsuccess = () => {
      const tasks = request.result || []
      // プロジェクトコード、工程コード、工程詳細コードが一致するタスクをフィルタリング
      const filteredTasks = tasks.filter(
        (task: Task) =>
          task.projectCode === projectCode &&
          task.processCode === processCode &&
          task.processDetailCode === processDetailCode,
      )
      resolve(filteredTasks)
    }

    request.onerror = () => {
      reject(new Error(`Failed to get tasks by project info`))
    }

    transaction.oncomplete = () => {
      db.close()
    }
  })
}

// 複数のタスクを一括更新する関数
export async function updateTasksProjectInfo(
  tasks: Task[],
  projectInfo: {
    projectCode: string
    projectName: string
    processCode: string
    processName: string
    processDetailCode: string
    processDetailName: string
  },
): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORES.TASKS, "readwrite")
    const store = transaction.objectStore(STORES.TASKS)

    let completed = 0
    let errors = 0

    tasks.forEach((task) => {
      // タスクのプロジェクト情報を更新
      const updatedTask = {
        ...task,
        projectCode: projectInfo.projectCode,
        projectName: projectInfo.projectName,
        processCode: projectInfo.processCode,
        processName: projectInfo.processName,
        processDetailCode: projectInfo.processDetailCode,
        processDetailName: projectInfo.processDetailName,
      }

      const request = store.put(updatedTask)

      request.onsuccess = () => {
        completed++
        if (completed + errors === tasks.length) {
          if (errors === 0) {
            resolve()
          } else {
            reject(new Error(`Failed to update ${errors} tasks`))
          }
        }
      }

      request.onerror = () => {
        errors++
        if (completed + errors === tasks.length) {
          reject(new Error(`Failed to update ${errors} tasks`))
        }
      }
    })

    // タスクが0件の場合は即時完了
    if (tasks.length === 0) {
      resolve()
    }

    transaction.oncomplete = () => {
      db.close()
    }
  })
}

// タイマーセッション関連の操作
export async function saveTimerSession(session: TimerSession): Promise<void> {
  return saveData(STORES.TIMER_SESSIONS, session)
}

export async function getAllTimerSessions(): Promise<TimerSession[]> {
  return getAllData<TimerSession>(STORES.TIMER_SESSIONS)
}

export async function getTimerSessionsByDate(date: string): Promise<TimerSession[]> {
  return getDataByIndex<TimerSession>(STORES.TIMER_SESSIONS, "date", date)
}

export async function getTimerSessionsByProject(projectId: string): Promise<TimerSession[]> {
  return getDataByIndex<TimerSession>(STORES.TIMER_SESSIONS, "projectId", projectId)
}

// アクティブタイマー関連の操作
export interface ActiveTimer {
  projectId: string
  startTime: number
  lastUpdated: number
}

export async function saveActiveTimer(timer: ActiveTimer): Promise<void> {
  return saveData(STORES.ACTIVE_TIMERS, timer)
}

export async function getActiveTimer(projectId: string): Promise<ActiveTimer | null> {
  return getData<ActiveTimer>(STORES.ACTIVE_TIMERS, projectId)
}

export async function getAllActiveTimers(): Promise<ActiveTimer[]> {
  return getAllData<ActiveTimer>(STORES.ACTIVE_TIMERS)
}

export async function deleteActiveTimer(projectId: string): Promise<void> {
  return deleteData(STORES.ACTIVE_TIMERS, projectId)
}

// ユーザー情報関連の操作
export async function saveUserInfo(userInfo: UserInfo): Promise<void> {
  return saveData(STORES.USER_INFO, { ...userInfo, id: "current" })
}

export async function getUserInfo(): Promise<UserInfo | null> {
  return getData<UserInfo>(STORES.USER_INFO, "current")
}
