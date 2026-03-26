const fs = require('fs');

const file = 'frontend-react/src/components/community/BlogInfoContent.tsx';
let content = fs.readFileSync(file, 'utf8');

// Add imports
content = content.replace(
  "import { Copy, Flag, QrCode, X, Bell, Gear, DotsThreeVertical, ShareNetwork } from '@phosphor-icons/react'",
  "import { Copy, Flag, QrCode, X, Bell, Gear, DotsThreeVertical, ShareNetwork, Prohibit } from '@phosphor-icons/react'"
);

if (!content.includes('import { banUserInBlog }')) {
  content = content.replace(
    "import { getR2ImageSrcForBlog } from '@/lib/r2-url-helper'",
    "import { getR2ImageSrcForBlog } from '@/lib/r2-url-helper'\nimport { banUserInBlog } from '@/api/blogs'\nimport { useQueryClient } from '@tanstack/react-query'\nimport { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'\nimport { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'\nimport { Label } from '@/components/ui/label'\nimport { Textarea } from '@/components/ui/textarea'"
  );
}

// Add state
const stateAdd = `
  const queryClient = useQueryClient()
  const [banDialogOpen, setBanDialogOpen] = useState(false)
  const [userToBan, setUserToBan] = useState<{ id: string; username: string; avatar_url?: string | null; role?: string } | null>(null)
  const [banDuration, setBanDuration] = useState('24h')
  const [customHours, setCustomHours] = useState('')
  const [banReason, setBanReason] = useState('')
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const openBanDialog = (user: any) => {
    setUserToBan(user)
    setBanReason('')
    setBanDuration('24h')
    setCustomHours('')
    setBanDialogOpen(true)
  }

  const handleBanUser = async () => {
    if (!userToBan) return
    setActionLoading(userToBan.id)
    try {
      let expiresAt: string | null = null;
      if (banDuration !== "permanent") {
        let hours = 24;
        if (banDuration === "custom") {
          hours = Number(customHours) || 24;
        } else {
          const match = banDuration.match(/^(\d+)(h|d)$/);
          if (match) {
            const val = parseInt(match[1], 10);
            if (match[2] === 'h') hours = val;
            if (match[2] === 'd') hours = val * 24;
          }
        }
        expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
      }

      await banUserInBlog(blog.id, userToBan.id, banReason.trim() || undefined, expiresAt || undefined)
      queryClient.invalidateQueries({ queryKey: ['blog-bans', blog.id] });
      queryClient.invalidateQueries({ queryKey: ['blog-users', blog.id] });
      queryClient.invalidateQueries({ queryKey: ['blog-members', blog.id] });
      setBanDialogOpen(false)
      setUserToBan(null)
      toast.success(t('blog.userBanned', { defaultValue: 'Пользователь забанен' }))
    } catch (error) {
      toast.error(t('common.error', { defaultValue: 'Произошла ошибка' }))
    } finally {
      setActionLoading(null)
    }
  }
`;

content = content.replace(
  "const initial = blog.name?.[0]?.toUpperCase() ?? '?'",
  stateAdd + "\n  const initial = blog.name?.[0]?.toUpperCase() ?? '?'"
);

// Add DropdownMenuItem
const dropDownItem = `                            {(isOwner || isAdmin) && (
                              <DropdownMenuItem
                                className="gap-2 text-destructive focus:text-destructive"
                                onClick={() => openBanDialog(user)}
                              >
                                <Prohibit size={16} />
                                {t('blog.banUser') || 'Забанить пользователя'}
                              </DropdownMenuItem>
                            )}`;

// We need to add it after manageUser
content = content.replace(
  /\{\(isOwner \|\| isAdmin\) && \(\s*<DropdownMenuItem\s*className="gap-2"\s*onClick=\{\(\) => setManageUser\(user\)\}\s*>\s*\{t\('blog\.manageUser'\) \|\| 'Управлять пользователем'\}\s*<\/DropdownMenuItem>\s*\)\}/g,
  `{(isOwner || isAdmin) && (
                              <DropdownMenuItem
                                className="gap-2"
                                onClick={() => setManageUser(user)}
                              >
                                {t('blog.manageUser') || 'Управлять пользователем'}
                              </DropdownMenuItem>
                            )}
${dropDownItem}`
);

// Add Dialog at the end
const dialogCode = `
      {/* Ban Dialog */}
      <Dialog open={banDialogOpen} onOpenChange={setBanDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('blog.banUser') || 'Ban User'}</DialogTitle>
            <DialogDescription>
              {t('blog.banDescription', { defaultValue: 'Вы уверены, что хотите забанить пользователя @' })}{userToBan?.username}?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>{t('admin.users.banDuration') || 'Срок бана'}</Label>
              <Select value={banDuration} onValueChange={setBanDuration}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1h">1 {t('admin.users.hour') || 'час'}</SelectItem>
                  <SelectItem value="6h">6 {t('admin.users.hours') || 'часов'}</SelectItem>
                  <SelectItem value="12h">12 {t('admin.users.hours') || 'часов'}</SelectItem>
                  <SelectItem value="24h">24 {t('admin.users.hours') || 'часа'}</SelectItem>
                  <SelectItem value="3d">3 {t('admin.users.days') || 'дня'}</SelectItem>
                  <SelectItem value="7d">7 {t('admin.users.days') || 'дней'}</SelectItem>
                  <SelectItem value="14d">14 {t('admin.users.days') || 'дней'}</SelectItem>
                  <SelectItem value="30d">30 {t('admin.users.days') || 'дней'}</SelectItem>
                  <SelectItem value="permanent">{t('admin.users.permanent') || 'Навсегда'}</SelectItem>
                  <SelectItem value="custom">{t('admin.users.custom') || 'Свой срок (часы)'}</SelectItem>
                </SelectContent>
              </Select>
              {banDuration === 'custom' && (
                <div className="flex items-center gap-2 mt-2">
                  <Input
                    type="number"
                    min="1"
                    placeholder={t('admin.users.customHoursPlaceholder') || 'Кол-во часов'}
                    value={customHours}
                    onChange={(e) => setCustomHours(e.target.value)}
                    className="w-32"
                  />
                  <span className="text-sm text-muted-foreground">{t('admin.users.hours') || 'часов'}</span>
                </div>
              )}
            </div>
            <div>
              <Label>{t('blog.banReasonOptional') || 'Причина бана (необязательно)'}</Label>
              <Textarea
                className="mt-1.5"
                placeholder={t('blog.banReasonPlaceholder') || 'Укажите причину для пользователя...'}
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBanDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="destructive" onClick={handleBanUser} disabled={actionLoading === userToBan?.id}>
              {actionLoading === userToBan?.id ? t('common.processing') : t('blog.confirmBan')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
`;

content = content.replace(
  "{manageUser && (",
  dialogCode + "\n      {manageUser && ("
);

fs.writeFileSync(file, content);
