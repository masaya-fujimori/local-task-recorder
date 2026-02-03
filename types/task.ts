export interface Task {
  id: string
  projectCode: string
  projectName: string
  processCode: string
  processName: string
  processDetailCode: string
  processDetailName: string
  workDate: string
  hoursWorked: number
  minutesWorked: number
  minutesTotal?: number
  timeDisplay?: string
  regularOvertime: number
  nightOvertime: number
  holidayOvertime: number
  holidayNightOvertime: number
  amount: string
  workDescription: string
}
