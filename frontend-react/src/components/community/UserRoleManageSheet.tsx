import { useState } from 'react'
import { useTranslation } from '@/hooks/useTranslation'
import { Shield, BookOpen, ChatCircle, Users, Gear, Pencil, Eye, Trash } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { logger } from '@/lib/logger'

interface UserPermissions {
  canPublishPosts: boolean
  canEditPosts: boolean
  canDeletePosts: boolean
  canManageComments: boolean
  canViewStats: boolean
  canManageUsers: boolean
  canEditBlogSettings: boolean
  maxPostsPerDay: number
}

interface BlogUser {
  id: string
  username: string
  avatar_url?: string | null
  role?: string
}

interface UserRoleManageSheetProps {
  user: BlogUser
  open: boolean
  onOpenChange: (open: boolean) => void
  currentRole: string
  onSave: (role: string, permissions: UserPermissions) => Promise<void>
  isOwner: boolean
  isAdmin: boolean
}

const defaultPermissions: UserPermissions = {
  canPublishPosts: false,
  canEditPosts: false,
  canDeletePosts: false,
  canManageComments: false,
  canViewStats: false,
  canManageUsers: false,
  canEditBlogSettings: false,
  maxPostsPerDay: 5,
}

const rolePermissions: Record<string, UserPermissions> = {
  member: {
    canPublishPosts: false,
    canEditPosts: false,
    canDeletePosts: false,
    canManageComments: false,
    canViewStats: false,
    canManageUsers: false,
    canEditBlogSettings: false,
    maxPostsPerDay: 1,
  },
  moderator: {
    canPublishPosts: true,
    canEditPosts: true,
    canDeletePosts: false,
    canManageComments: true,
    canViewStats: true,
    canManageUsers: false,
    canEditBlogSettings: false,
    maxPostsPerDay: 10,
  },
  editor: {
    canPublishPosts: true,
    canEditPosts: true,
    canDeletePosts: true,
    canManageComments: true,
    canViewStats: true,
    canManageUsers: false,
    canEditBlogSettings: false,
    maxPostsPerDay: 20,
  },
  admin: {
    canPublishPosts: true,
    canEditPosts: true,
    canDeletePosts: true,
    canManageComments: true,
    canViewStats: true,
    canManageUsers: true,
    canEditBlogSettings: false,
    maxPostsPerDay: 50,
  },
}

export function UserRoleManageSheet({ 
  user, 
  open, 
  onOpenChange, 
  currentRole, 
  onSave,
  isOwner,
  isAdmin 
}: UserRoleManageSheetProps) {
  const { t } = useTranslation()
  const [selectedRole, setSelectedRole] = useState(currentRole || 'member')
  const [permissions, setPermissions] = useState<UserPermissions>(
    rolePermissions[currentRole] || defaultPermissions
  )
  const [loading, setLoading] = useState(false)

  const handleRoleChange = (role: string) => {
    setSelectedRole(role)
    setPermissions(rolePermissions[role] || defaultPermissions)
  }

  const handlePermissionChange = (key: keyof UserPermissions, value: boolean | number) => {
    setPermissions(prev => ({
      ...prev,
      [key]: value
    }))
  }

  const handleSave = async () => {
    setLoading(true)
    try {
      await onSave(selectedRole, permissions)
      onOpenChange(false)
    } catch (error) {
      logger.error('[UserRoleManageSheet] Failed to save user role:', error)
    } finally {
      setLoading(false)
    }
  }

  const canEditRole = isOwner || isAdmin

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Shield size={20} />
            {t('blog.roleManageTitle', { defaultValue: 'Управление ролью пользователя' })}
          </SheetTitle>
          <SheetDescription>
            {t('blog.roleManageDescription', { username: user.username, defaultValue: `Настройте роль и индивидуальные права для @${user.username}` })}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 mt-6">
          {/* Role Selection */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t('blog.userRole', { defaultValue: 'Роль пользователя' })}</Label>
            <Select value={selectedRole} onValueChange={handleRoleChange} disabled={!canEditRole}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="member">{t('blog.member', { defaultValue: 'Участник' })}</SelectItem>
                <SelectItem value="moderator">{t('blog.moderator', { defaultValue: 'Модератор' })}</SelectItem>
                <SelectItem value="editor">{t('blog.editor', { defaultValue: 'Редактор' })}</SelectItem>
                {(isOwner || isAdmin) && <SelectItem value="admin">{t('blog.administrator', { defaultValue: 'Администратор' })}</SelectItem>}
              </SelectContent>
            </Select>
          </div>

          {/* Permissions */}
          <div className="space-y-4">
            <Label className="text-sm font-medium">{t('blog.individualPermissions', { defaultValue: 'Индивидуальные права доступа' })}</Label>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Pencil size={16} />
                  <span className="text-sm">{t('blog.canPublishPosts', { defaultValue: 'Публиковать посты' })}</span>
                </div>
                <Switch
                  checked={permissions.canPublishPosts}
                  onCheckedChange={(checked) => handlePermissionChange('canPublishPosts', checked)}
                  disabled={!canEditRole}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen size={16} />
                  <span className="text-sm">{t('blog.canEditPosts', { defaultValue: 'Редактировать посты' })}</span>
                </div>
                <Switch
                  checked={permissions.canEditPosts}
                  onCheckedChange={(checked) => handlePermissionChange('canEditPosts', checked)}
                  disabled={!canEditRole}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trash size={16} />
                  <span className="text-sm">{t('blog.canDeletePosts', { defaultValue: 'Удалять посты' })}</span>
                </div>
                <Switch
                  checked={permissions.canDeletePosts}
                  onCheckedChange={(checked) => handlePermissionChange('canDeletePosts', checked)}
                  disabled={!canEditRole}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ChatCircle size={16} />
                  <span className="text-sm">{t('blog.canManageComments', { defaultValue: 'Управлять комментариями' })}</span>
                </div>
                <Switch
                  checked={permissions.canManageComments}
                  onCheckedChange={(checked) => handlePermissionChange('canManageComments', checked)}
                  disabled={!canEditRole}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye size={16} />
                  <span className="text-sm">{t('blog.canViewStats', { defaultValue: 'Просматривать статистику' })}</span>
                </div>
                <Switch
                  checked={permissions.canViewStats}
                  onCheckedChange={(checked) => handlePermissionChange('canViewStats', checked)}
                  disabled={!canEditRole}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users size={16} />
                  <span className="text-sm">{t('blog.canManageUsersPerm', { defaultValue: 'Управлять пользователями' })}</span>
                </div>
                <Switch
                  checked={permissions.canManageUsers}
                  onCheckedChange={(checked) => handlePermissionChange('canManageUsers', checked)}
                  disabled={!canEditRole}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gear size={16} />
                  <span className="text-sm">{t('blog.canEditBlogSettings', { defaultValue: 'Редактировать настройки блога' })}</span>
                </div>
                <Switch
                  checked={permissions.canEditBlogSettings}
                  onCheckedChange={(checked) => handlePermissionChange('canEditBlogSettings', checked)}
                  disabled={!canEditRole}
                />
              </div>
            </div>
          </div>

          {/* Posts Limit */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              {t('blog.maxPostsPerDay', { count: permissions.maxPostsPerDay, defaultValue: `Максимум постов в день: ${permissions.maxPostsPerDay}` })}
            </Label>
            <Slider
              value={[permissions.maxPostsPerDay]}
              onValueChange={([value]) => handlePermissionChange('maxPostsPerDay', value)}
              max={100}
              min={1}
              step={1}
              disabled={!canEditRole}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>1</span>
              <span>50</span>
              <span>100</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
              {t('common.cancel', { defaultValue: 'Отмена' })}
            </Button>
            <Button onClick={handleSave} disabled={loading || !canEditRole} className="flex-1">
              {loading ? t('common.saving', { defaultValue: 'Сохранение...' }) : t('common.save', { defaultValue: 'Сохранить' })}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
