// Format date for display (YYYY年MM月DD日)
export function formatDate(date: Date): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

// Format date for input element (YYYY-MM-DD) - JST対応
export function formatDateForInput(date: Date): string {
  const year = date.getFullYear()
  const month = (date.getMonth() + 1).toString().padStart(2, "0")
  const day = date.getDate().toString().padStart(2, "0")
  return `${year}-${month}-${day}`
}

// Get JST date string (YYYY-MM-DD)
export function getJSTDateString(date: Date): string {
  const year = date.getFullYear()
  const month = (date.getMonth() + 1).toString().padStart(2, "0")
  const day = date.getDate().toString().padStart(2, "0")
  return `${year}-${month}-${day}`
}

// Get today's date in JST (YYYY-MM-DD)
export function getTodayJST(): string {
  return getJSTDateString(new Date())
}
