"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { AlertTriangle } from "lucide-react"
import type { Project } from "@/types/project"

interface DeleteConfirmationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: Project | null
  onConfirm: () => void
}

export function DeleteConfirmationDialog({ open, onOpenChange, project, onConfirm }: DeleteConfirmationDialogProps) {
  if (!project) return null

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            プロジェクトの削除
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-3">
            <div>以下のプロジェクトを削除しようとしています：</div>

            <div className="bg-muted p-3 rounded-md">
              <div className="font-medium text-foreground">{project.projectName}</div>
              <div className="text-sm text-muted-foreground mt-1">プロジェクトコード: {project.projectCode}</div>
              <div className="text-sm text-muted-foreground">工程: {project.processName}</div>
              {project.processDetailName && (
                <div className="text-sm text-muted-foreground">工程詳細: {project.processDetailName}</div>
              )}
            </div>

            <div className="text-destructive font-medium">⚠️ この操作は取り消すことができません</div>

            <div className="text-sm">
              プロジェクトを削除すると、関連する設定も削除されます。 ただし、既存のタスクデータは削除されません。
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>キャンセル</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            削除する
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
