export interface UserSettings {
  id?: string
  pcCode: string
  pcName: string
  employeeCode: string
  employeeName: string
}

export interface ProjectDefaults {
  id?: string
  projectId: string
  regularOvertime: number
  nightOvertime: number
  holidayOvertime: number
  holidayNightOvertime: number
  amount: string
  workDescription: string
}
