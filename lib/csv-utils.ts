import type { Task } from "@/types/task"
import { getUserSettings } from "@/lib/settings-db"

// Function to export tasks to CSV
export async function exportToCsv(tasks: Task[], monthInfo?: string) {
  // Get user settings for basic information
  const userSettings = await getUserSettings()

  // CSV header
  const header = [
    "PCコード",
    "PC名",
    "プロジェクトコード",
    "プロジェクト名",
    "工程コード",
    "工程名",
    "工程詳細コード",
    "工程詳細名",
    "従業員コード",
    "従業員名",
    "作業日",
    "実績時間（h）",
    "実績時間（m）",
    "普通残業",
    "普通深夜",
    "休日残業",
    "休日深夜",
    "金額",
    "作業内容",
  ].join(",")

  // Convert tasks to CSV rows
  const rows = tasks.map((task) => {
    // 実績時間を自動計算
    const totalMinutes = (task.hoursWorked || 0) * 60 + (task.minutesWorked || 0)
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60
    const timeFormatted = `${hours}:${minutes.toString().padStart(2, "0")}`

    // 作業日を/区切りに変換 (2025-05-27 → 2025/05/27)
    const workDateFormatted = task.workDate ? task.workDate.replace(/-/g, "/") : ""

    // 空の値は""で囲まず、値がある場合のみ""で囲む
    const formatValue = (value: string | number | undefined | null): string => {
      if (value === undefined || value === null || value === "") {
        return ""
      }
      // 数値の場合はそのまま返す
      if (typeof value === "number") {
        return value.toString()
      }
      // 文字列で値がある場合は""で囲む
      return `"${value}"`
    }

    return [
      userSettings?.pcCode || "", // ユーザー設定から取得
      formatValue(userSettings?.pcName), // ユーザー設定から取得
      task.projectCode || "",
      formatValue(task.projectName),
      task.processCode || "",
      formatValue(task.processName),
      task.processDetailCode || "",
      formatValue(task.processDetailName),
      userSettings?.employeeCode || "", // ユーザー設定から取得
      formatValue(userSettings?.employeeName), // ユーザー設定から取得
      workDateFormatted,
      timeFormatted, // 実績時間（h）- 時:分形式
      totalMinutes, // 実績時間（m）- 総分数
      task.regularOvertime || 0,
      task.nightOvertime || 0,
      task.holidayOvertime || 0,
      task.holidayNightOvertime || 0,
      formatValue(task.amount),
      formatValue(task.workDescription),
    ].join(",")
  })

  // Combine header and rows
  const csv = [header, ...rows].join("\n")

  // Create filename with month info if provided
  const baseFilename = monthInfo
    ? `tasks_export_${monthInfo}_${new Date().toISOString().slice(0, 10)}`
    : `tasks_export_${new Date().toISOString().slice(0, 10)}`

  // Create a blob and download
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.setAttribute("href", url)
  link.setAttribute("download", `${baseFilename}.csv`)
  link.style.visibility = "hidden"
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

// Function to import tasks from CSV
export async function importFromCsv(file: File): Promise<Task[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (event) => {
      try {
        const csv = event.target?.result as string
        const lines = csv.split("\n")

        // Skip header
        const dataLines = lines.slice(1)

        const tasks: Task[] = dataLines
          .filter((line) => line.trim() !== "") // Skip empty lines
          .map((line, index) => {
            // Split by comma, but respect quotes
            const values: string[] = []
            let currentValue = ""
            let insideQuotes = false

            for (let i = 0; i < line.length; i++) {
              const char = line[i]

              if (char === '"') {
                insideQuotes = !insideQuotes
              } else if (char === "," && !insideQuotes) {
                values.push(currentValue)
                currentValue = ""
              } else {
                currentValue += char
              }
            }

            // Add the last value
            values.push(currentValue)

            // Parse time format (e.g., "2:00" to hours and minutes)
            let hoursWorked = 0
            let minutesWorked = 0

            if (values[11] && values[11].includes(":")) {
              const [hours, minutes] = values[11].split(":")
              hoursWorked = Number.parseInt(hours, 10) || 0
              minutesWorked = Number.parseInt(minutes, 10) || 0
            } else if (values[12]) {
              // 総分数から時間と分を計算
              const totalMinutes = Number.parseInt(values[12], 10) || 0
              hoursWorked = Math.floor(totalMinutes / 60)
              minutesWorked = totalMinutes % 60
            }

            // Clean up quoted values
            const cleanValue = (val: string) => val.replace(/^"|"$/g, "")

            // 作業日を-区切りに変換 (2025/05/27 → 2025-05-27)
            const workDate = values[10] ? values[10].replace(/\//g, "-") : ""

            return {
              id: Date.now().toString() + index, // Generate unique ID
              // 基本情報はインポート時に無視（ユーザー設定から取得するため）
              projectCode: values[2] || "",
              projectName: cleanValue(values[3] || ""),
              processCode: values[4] || "",
              processName: cleanValue(values[5] || ""),
              processDetailCode: values[6] || "",
              processDetailName: cleanValue(values[7] || ""),
              workDate,
              hoursWorked,
              minutesWorked,
              minutesTotal: hoursWorked * 60 + minutesWorked,
              timeDisplay: `${hoursWorked}:${minutesWorked.toString().padStart(2, "0")}`,
              regularOvertime: Number.parseInt(values[13], 10) || 0,
              nightOvertime: Number.parseInt(values[14], 10) || 0,
              holidayOvertime: Number.parseInt(values[15], 10) || 0,
              holidayNightOvertime: Number.parseInt(values[16], 10) || 0,
              amount: cleanValue(values[17] || "0"),
              workDescription: cleanValue(values[18] || ""),
            }
          })

        resolve(tasks)
      } catch (error) {
        reject(error)
      }
    }

    reader.onerror = () => {
      reject(new Error("Failed to read file"))
    }

    reader.readAsText(file)
  })
}
