import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { SiteHeader } from '@/components/SiteHeader'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Trophy,
  Code,
  MessageSquare,
  ArrowRight,
  Clock,
  TrendingUp,
  ThumbsUp,
  Play,
} from 'lucide-react'

export default function ForumLandingPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [videoLoaded, setVideoLoaded] = useState(false)
  const [videoError, setVideoError] = useState(false)

  // Timeout fallback if video doesn't load
  useEffect(() => {
    if (videoLoaded) return

    const timeout = setTimeout(() => {
      if (!videoLoaded) {
        setVideoError(true)
      }
    }, 15000) // 15 seconds timeout

    return () => clearTimeout(timeout)
  }, [videoLoaded])

  const handleMainCTA = () => {
    navigate('/forum')
  }

  // Теги для бегущей строки
  const techTags = [
    'React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Node.js',
    'Python', 'Go', 'Rust', 'Docker', 'Kubernetes',
    'PostgreSQL', 'Redis', 'GraphQL', 'REST API', 'WebSocket',
    'AI/ML', 'DevOps', 'Cloud', 'Microservices', 'System Design',
  ]

  // Превью статей - реалистичные данные
  const previewArticles = [
    {
      id: '1',
      titleKey: 'forumLanding.articles.article1.title',
      authorKey: 'forumLanding.articles.article1.author',
      tags: ['React', 'State'],
      readTime: 7,
      views: 847,
      likes: 43,
    },
    {
      id: '2',
      titleKey: 'forumLanding.articles.article2.title',
      authorKey: 'forumLanding.articles.article2.author',
      tags: ['Docker', 'DevOps'],
      readTime: 11,
      views: 1203,
      likes: 89,
    },
    {
      id: '3',
      titleKey: 'forumLanding.articles.article3.title',
      authorKey: 'forumLanding.articles.article3.author',
      tags: ['Stories', 'Backend'],
      readTime: 4,
      views: 3891,
      likes: 267,
    },
  ]



  return (
    <div className="min-h-screen bg-background">
      <SiteHeader transparent />

      {/* Hero Section - Asymmetric */}
      <section className="relative overflow-hidden">
        {/* Subtle background decoration - bottom left */}
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-primary/3 rounded-full blur-3xl pointer-events-none hidden lg:block" />
        
        <div className="container px-6 pt-12 pb-16 sm:pt-16 sm:pb-16 lg:pt-20 lg:pb-20">
          <div className="grid lg:grid-cols-[1.1fr_1fr] gap-8 lg:gap-16 items-center">
            {/* Left: Text content */}
            <div className="space-y-6 sm:space-y-6 max-w-xl">
              <h1 className="text-4xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.1]">
                {t('forumLanding.hero.title')}
              </h1>
              
              <p className="text-base sm:text-lg lg:text-xl text-muted-foreground leading-relaxed">
                {t('forumLanding.hero.description')}
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 pt-1 sm:pt-2">
                <Button
                  size="lg"
                  className="text-sm sm:text-base px-5 sm:px-6 h-11 sm:h-12 w-full sm:w-auto"
                  onClick={handleMainCTA}
                >
                  {t('forumLanding.hero.startFree')}
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="text-sm sm:text-base px-5 sm:px-6 h-11 sm:h-12 w-full sm:w-auto"
                  onClick={() => navigate('/forum')}
                >
                  {t('forumLanding.hero.pricing')}
                </Button>
              </div>
            </div>

            {/* Right: Article card preview - compact, centered in column */}
            <div className="hidden lg:flex lg:justify-center lg:w-full relative">
              <div className="relative w-fit max-w-[320px]">
                {/* Background glow behind card */}
                <div className="absolute inset-0 -m-32 bg-primary/5 rounded-full blur-3xl opacity-60 pointer-events-none" aria-hidden="true" />
                <Card className="relative overflow-hidden border border-border/40 bg-card hover:border-primary/50 transition-all duration-300 transform rotate-1 hover:rotate-0 shadow-lg">
                {/* Preview image placeholder - smaller */}
                <div className="relative w-full overflow-hidden border-b border-border/40 bg-muted/30">
                  <div className="aspect-[16/10] w-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10">
                    <Code className="w-8 h-8 text-primary/30" />
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
                  <h2 className="text-base font-semibold tracking-tight text-foreground leading-snug line-clamp-2">
                    {t('forumLanding.demoCard.title')}&nbsp;&nbsp;
                    <span className="inline-block w-[2px] h-[1em] bg-foreground align-middle animate-[caret-blink_1s_infinite]" />
                  </h2>

                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <div className="w-4 h-4 rounded-full bg-gradient-to-br from-primary/50 to-primary/20 flex items-center justify-center text-[8px] font-medium text-primary-foreground">
                        D
                      </div>
                      <span className="font-medium">{t('forumLanding.demoCard.author')}</span>
                    </div>
                    <span className="text-muted-foreground/50">·</span>
                    <span>{t('forumLanding.demoCard.timeAgo')}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Badge variant="secondary" className="rounded text-[10px] px-1.5 py-0 bg-primary/10 text-primary">
                      Rust
                    </Badge>
                    <Badge variant="secondary" className="rounded text-[10px] px-1.5 py-0 bg-primary/10 text-primary">
                      Performance
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span>{t('forumLanding.demoCard.readTime')}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <TrendingUp className="h-3 w-3" />
                      <span>{t('forumLanding.demoCard.views')}</span>
                    </div>
                  </div>
                </div>
              </Card>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Tech Marquee */}
      <section className="border-y border-border/40 bg-muted/20 overflow-hidden py-3 sm:py-5">
        <div className="flex animate-marquee gap-5 sm:gap-8 whitespace-nowrap">
          {[...techTags, ...techTags].map((tag, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors cursor-default"
            >
              <span className="w-1 sm:w-1.5 h-1 sm:h-1.5 rounded-full bg-primary/60" />
              {tag}
            </span>
          ))}
        </div>
      </section>


      {/* Features - Video demo section */}
      <section className="relative bg-muted/30 border-y border-border/40 overflow-hidden">
        {/* Glow effect behind video section */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-primary/5 rounded-full blur-3xl opacity-60 pointer-events-none" />
        
        <div className="container relative px-6 py-14 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-[1.2fr_1fr] gap-8 lg:gap-12 items-center">
            {/* Left - YouTube Video */}
            <div className="relative w-full md:max-w-[600px] lg:max-w-none mx-auto order-2 lg:order-1">
              <div className="relative w-full aspect-video rounded-lg overflow-hidden border border-border/40 shadow-lg bg-muted">
                {/* Placeholder while loading or error */}
                {(!videoLoaded || videoError) && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted gap-4">
                    <div className="relative">
                      <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center border-2 border-primary/20">
                        <Play className="w-6 h-6 text-primary ml-0.5" />
                      </div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-14 h-14 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-medium text-foreground">Loading video...</p>
                      {videoError && (
                        <p className="text-xs text-muted-foreground mt-1">Failed to load. Please refresh.</p>
                      )}
                    </div>
                  </div>
                )}
                <iframe
                  src="https://www.youtube.com/embed/HD9I4L5klGo"
                  title="Aetheris Demo"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className={`absolute inset-0 w-full h-full transition-opacity duration-500 ${videoLoaded && !videoError ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                  onLoad={() => {
                    setVideoLoaded(true)
                    setVideoError(false)
                  }}
                />
              </div>
            </div>

            {/* Right - Text */}
            <div className="space-y-4 order-1 lg:order-2">
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground">
                {t('forumLanding.features.title')}
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t('forumLanding.features.subtitle')}
              </p>
              
              {/* Feature list - minimal */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3">
                  <MessageSquare className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-sm text-foreground">{t('forumLanding.features.card1.title')}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Trophy className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-sm text-foreground">{t('forumLanding.features.card2.title')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Articles Preview */}
      <section className="container px-6 py-16 sm:py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-6">
          <div>
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground">
              {t('forumLanding.articles.latestTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">
              {t('forumLanding.articles.latestSubtitle')}
            </p>
          </div>
          <Button variant="ghost" size="sm" className="self-start sm:self-auto text-xs sm:text-sm h-8 sm:h-9" onClick={() => navigate('/forum')}>
            {t('forumLanding.articles.viewAll')}
            <ArrowRight className="ml-1 w-3.5 sm:w-4 h-3.5 sm:h-4" />
          </Button>
        </div>

        {/* Horizontal scroll on mobile, grid on larger screens */}
        <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 overflow-x-auto pb-2 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory sm:snap-none">
          {previewArticles.map((article, idx) => (
            <Card
              key={article.id}
              className={`p-3 sm:p-4 border-border/50 hover:border-primary/30 hover:shadow-md transition-all duration-200 cursor-pointer group flex-shrink-0 w-[260px] sm:w-auto snap-start ${
                idx === 2 ? 'bg-primary/[0.02]' : ''
              }`}
              onClick={() => navigate('/forum')}
            >
              <div className="flex flex-wrap gap-1 sm:gap-1.5 mb-2 sm:mb-3">
                {article.tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0 h-4 sm:h-5 bg-muted text-muted-foreground border-0"
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
              
              <h3 className="text-sm sm:text-base font-semibold text-foreground mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                {t(article.titleKey)}
              </h3>
              
              <div className="flex items-center justify-between text-[10px] sm:text-xs text-muted-foreground mt-auto pt-2 sm:pt-3 border-t border-border/40">
                <span className="text-primary/80">{t(article.authorKey)}</span>
                <div className="flex items-center gap-2 sm:gap-3">
                  <span className="flex items-center gap-0.5 sm:gap-1">
                    <Clock className="w-2.5 sm:w-3 h-2.5 sm:h-3" />
                    {article.readTime} {t('forumLanding.articles.minRead')}
                  </span>
                  {idx !== 0 && (
                    <span className="flex items-center gap-0.5 sm:gap-1">
                      <ThumbsUp className="w-2.5 sm:w-3 h-2.5 sm:h-3" />
                      {article.likes}
                    </span>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Final CTA - left aligned */}
      <section className="container px-6 py-20 sm:py-18 lg:py-24">
        <div className="max-w-2xl">
          <h2 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold text-foreground mb-3 sm:mb-4">
            {t('forumLanding.finalCta.title')}{' '}
            <span className="text-primary">{t('forumLanding.finalCta.titleHighlight')}</span>
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground mb-5 sm:mb-6 max-w-lg">
            {t('forumLanding.finalCta.description')}
          </p>
          <Button size="lg" className="h-11 sm:h-12 px-6 sm:px-8 text-sm sm:text-base w-full sm:w-auto" onClick={() => navigate('/auth')}>
            {t('forumLanding.finalCta.registerFree')}
            <ArrowRight className="ml-2 w-4 h-4" />
          </Button>
        </div>
      </section>

    </div>
  )
}
