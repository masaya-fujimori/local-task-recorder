import { saveData, getData, getAllData, deleteData, STORES } from "@/lib/db"
import type { UserSettings, ProjectDefaults } from "@/types/settings"

// ユーザー設定関連の操作
export async function saveUserSettings(settings: UserSettings): Promise<void> {
  return saveData(STORES.USER_SETTINGS, { ...settings, id: "default" })
}

export async function getUserSettings(): Promise<UserSettings | null> {
  return getData<UserSettings>(STORES.USER_SETTINGS, "default")
}

// プロジェクトデフォルト設定関連の操作
export async function saveProjectDefaults(defaults: ProjectDefaults): Promise<void> {
  return saveData(STORES.PROJECT_DEFAULTS, { ...defaults, id: defaults.projectId })
}

export async function getProjectDefaults(projectId: string): Promise<ProjectDefaults | null> {
  return getData<ProjectDefaults>(STORES.PROJECT_DEFAULTS, projectId)
}

export async function getAllProjectDefaults(): Promise<ProjectDefaults[]> {
  return getAllData<ProjectDefaults>(STORES.PROJECT_DEFAULTS)
}

export async function deleteProjectDefaults(projectId: string): Promise<void> {
  return deleteData(STORES.PROJECT_DEFAULTS, projectId)
}
