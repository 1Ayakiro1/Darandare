/**
 * Share panel with social media buttons
 */
import { useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetClose,
  SheetDescription,
} from '@/components/ui/sheet';
import { Drawer } from '@/components/ui/drawer';
import { MOBILE_BREAKPOINT } from '@/lib/constants';
import { toast } from 'sonner';
import { 
  X, 
  TelegramLogo, 
  WhatsappLogo, 
  MetaLogo, 
  XLogo, 
  LinkSimple,
  Copy
} from '@phosphor-icons/react';

interface SharePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  url: string;
  title: string;
}

export function SharePanel({ open, onOpenChange, url, title }: SharePanelProps) {
  const { t } = useTranslation();
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT);
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(t('common.linkCopied') || 'Link copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t('common.error') || 'Error');
    }
  };

  const socialNetworks = [
    {
      name: 'Telegram',
      icon: TelegramLogo,
      color: 'bg-[#0088cc]',
      hoverColor: 'hover:bg-[#0088cc]/90',
      shareUrl: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
    },
    {
      name: 'WhatsApp',
      icon: WhatsappLogo,
      color: 'bg-[#25D366]',
      hoverColor: 'hover:bg-[#25D366]/90',
      shareUrl: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`,
    },
    {
      name: 'Facebook',
      icon: MetaLogo,
      color: 'bg-[#1877F2]',
      hoverColor: 'hover:bg-[#1877F2]/90',
      shareUrl: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
    {
      name: 'X (Twitter)',
      icon: XLogo,
      color: 'bg-black',
      hoverColor: 'hover:bg-black/90',
      shareUrl: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
    },
    {
      name: 'LinkedIn',
      icon: LinkSimple,
      color: 'bg-[#0A66C2]',
      hoverColor: 'hover:bg-[#0A66C2]/90',
      shareUrl: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    {
      name: 'VK',
      icon: LinkSimple,
      color: 'bg-[#0077FF]',
      hoverColor: 'hover:bg-[#0077FF]/90',
      shareUrl: `https://vk.com/share.php?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`,
    },
  ];

  const handleSocialShare = (shareUrl: string) => {
    window.open(shareUrl, '_blank', 'width=600,height=400');
  };

  const content = (
    <>
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b p-4">
        {isMobile ? (
          <Drawer.Title className="truncate text-base font-semibold text-foreground sm:text-lg">
            {t('common.share') || 'Share'}
          </Drawer.Title>
        ) : (
          <SheetTitle className="truncate text-base font-semibold text-foreground sm:text-lg">
            {t('common.share') || 'Share'}
          </SheetTitle>
        )}
        <span className="sr-only">
          {isMobile ? <Drawer.Description>{t('common.share') || 'Share'}</Drawer.Description> : <SheetDescription>{t('common.share') || 'Share'}</SheetDescription>}
        </span>
        <div className="flex items-center gap-1">
          {isMobile ? (
            <Drawer.Close asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9" aria-label={t('common.close')}>
                <X className="h-4 w-4" />
              </Button>
            </Drawer.Close>
          ) : (
            <SheetClose asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9" aria-label={t('common.close')}>
                <X className="h-4 w-4" />
              </Button>
            </SheetClose>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="flex w-full min-w-0 shrink-0 flex-col gap-4 px-4 pb-4 text-left sm:px-5 sm:pb-5 max-md:pb-[calc(4.5rem+1.5rem+env(safe-area-inset-bottom,0px))] pt-4 sm:pt-5">
          
          {/* Blog info */}
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">{title}</h3>
            <p className="text-xs text-muted-foreground break-all">{url}</p>
          </div>

          {/* Social networks */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">
              {t('share.viaSocial') || 'Share via social media'}
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {socialNetworks.map((network) => {
                const Icon = network.icon;
                return (
                  <button
                    key={network.name}
                    type="button"
                    onClick={() => handleSocialShare(network.shareUrl)}
                    className={`${network.color} ${network.hoverColor} flex items-center justify-center gap-2 rounded-lg p-3 text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`}
                  >
                    <Icon size={20} weight="fill" />
                    <span className="text-sm font-medium">{network.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Copy link */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">
              {t('share.copyLink') || 'Copy link'}
            </h4>
            <Button
              variant="outline"
              onClick={handleCopyLink}
              className="w-full gap-2"
            >
              <Copy size={18} />
              {copied ? (t('common.copied') || 'Copied') : (t('common.copy') || 'Copy')}
            </Button>
          </div>
        </div>
      </div>
    </>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} direction="right">
        <Drawer.Content
          className="h-[96dvh] min-h-[92vh] flex flex-col p-0 gap-0"
          hideCloseButton
          showHandle
        >
          {content}
        </Drawer.Content>
      </Drawer>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md flex flex-col p-0 gap-0"
        hideCloseButton
      >
        {content}
      </SheetContent>
    </Sheet>
  );
}
