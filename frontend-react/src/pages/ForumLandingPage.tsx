import { useNavigate } from 'react-router-dom'
import { SiteHeader } from '@/components/SiteHeader'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Trophy,
  GraduationCap,
  Code,
  MessageSquare,
  Gamepad2,
  ArrowRight,
  Network,
  Flame,
  Crown,
  Star,
  Clock,
  ThumbsUp,
} from 'lucide-react'

export default function ForumLandingPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()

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
      title: 'Почему я перешёл с Redux на Zustand и не жалею',
      author: '@frontend_ninja',
      tags: ['React', 'State'],
      readTime: 7,
      views: 847,
      likes: 43,
    },
    {
      id: '2',
      title: 'Docker Compose для локальной разработки: мой сетап',
      author: '@devops_guy',
      tags: ['Docker', 'DevOps'],
      readTime: 11,
      views: 1203,
      likes: 89,
    },
    {
      id: '3',
      title: 'Как я сломал прод в пятницу вечером',
      author: '@honest_dev',
      tags: ['Stories', 'Backend'],
      readTime: 4,
      views: 3891,
      likes: 267,
    },
  ]

  const features = [
    {
      icon: MessageSquare,
      title: t('forumLanding.features.blog.title'),
      description: t('forumLanding.features.blog.description'),
    },
    {
      icon: GraduationCap,
      title: t('forumLanding.features.learning.title'),
      description: t('forumLanding.features.learning.description'),
    },
    {
      icon: Network,
      title: t('forumLanding.features.network.title'),
      description: t('forumLanding.features.network.description'),
    },
    {
      icon: Code,
      title: t('forumLanding.features.code.title'),
      description: t('forumLanding.features.code.description'),
    },
  ]


  return (
    <div className="min-h-screen bg-background">
      <SiteHeader transparent />

      {/* Hero Section - Asymmetric */}
      <section className="relative overflow-hidden">
        {/* Subtle background decoration - smaller on mobile */}
        <div className="absolute top-10 sm:top-20 right-0 w-[250px] sm:w-[400px] lg:w-[500px] h-[250px] sm:h-[400px] lg:h-[500px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[150px] sm:w-[250px] lg:w-[300px] h-[150px] sm:h-[250px] lg:h-[300px] bg-primary/3 rounded-full blur-3xl pointer-events-none" />
        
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

            {/* Right: Demo preview - hidden on very small screens, compact on mobile */}
            <div className="relative lg:ml-auto hidden sm:block">
              <Card className="p-0 overflow-hidden border-border/60 shadow-xl bg-card">
                {/* Mock editor header */}
                <div className="flex items-center gap-2 px-3 sm:px-4 py-2.5 sm:py-3 border-b border-border/40 bg-muted/30">
                  <div className="flex gap-1.5">
                    <div className="w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-red-400/80" />
                    <div className="w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-yellow-400/80" />
                    <div className="w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-green-400/80" />
                  </div>
                  <div className="flex-1 flex justify-center">
                    <span className="text-[10px] sm:text-xs text-muted-foreground font-medium">Новая статья</span>
                  </div>
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                </div>
                
                {/* Mock markdown content */}
                <div className="p-3 sm:p-4 text-xs sm:text-sm leading-relaxed space-y-2">
                  <div className="text-foreground font-semibold text-sm sm:text-base">
                    # Почему Rust быстрее Go
                  </div>
                  <div className="text-muted-foreground text-[11px] sm:text-xs">
                    Разбираем на примере веб-сервера
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <span className="px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] bg-primary/10 text-primary">Rust</span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] bg-muted text-muted-foreground">Performance</span>
                  </div>
                  <div className="pt-2 border-t border-border/30 text-muted-foreground/60 text-[10px] sm:text-xs">
                    <span className="text-primary/70">@rust_enjoyer</span>
                    <span className="mx-2">·</span>
                    <span>12 мин</span>
                    <span className="mx-2">·</span>
                    <span>2.1k просмотров</span>
                  </div>
                </div>
              </Card>
              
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


      {/* Features - asymmetric grid */}
      <section className="container px-6 py-14 sm:py-14 lg:py-16">
        <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6 sm:gap-8 lg:gap-12">
          {/* Main content - features */}
          <div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground mb-1.5 sm:mb-2">
              {t('forumLanding.features.title')}
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mb-5 sm:mb-8 max-w-lg">
              {t('forumLanding.features.subtitle')}
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {features.map((feature, i) => (
                <Card
                  key={i}
                  className="p-4 sm:p-5 border-border/50 bg-card hover:border-primary/30 hover:shadow-md sm:hover:-translate-y-0.5 transition-all duration-200"
                >
                  <feature.icon className="w-6 sm:w-8 h-6 sm:h-8 text-primary mb-2 sm:mb-3" />
                  <h3 className="text-sm sm:text-base font-semibold text-foreground mb-1">
                    {feature.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </Card>
              ))}
            </div>
          </div>

          {/* Side - gamification highlight */}
          <div className="lg:pt-12 mt-2 sm:mt-0">
            <Card className="p-4 sm:p-6 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
              <div className="flex items-center gap-2 mb-3 sm:mb-4">
                <Gamepad2 className="w-4 sm:w-5 h-4 sm:h-5 text-primary" />
                <span className="text-xs sm:text-sm font-medium text-primary">
                  {t('forumLanding.gamification.badge')}
                </span>
              </div>
              
              <h3 className="text-lg sm:text-xl font-bold text-foreground mb-1.5 sm:mb-2">
                {t('forumLanding.gamification.title')}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-5">
                {t('forumLanding.gamification.description')}
              </p>

              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <div className="flex items-center gap-2 p-2 sm:p-2.5 rounded-lg bg-background/60">
                  <Trophy className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <div className="text-base sm:text-lg font-bold text-foreground">
                      {t('forumLanding.gamification.achievementsCount')}
                    </div>
                    <div className="text-[9px] sm:text-[10px] text-muted-foreground truncate">
                      {t('forumLanding.gamification.achievementsLabel')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-2 sm:p-2.5 rounded-lg bg-background/60">
                  <Crown className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <div className="text-base sm:text-lg font-bold text-foreground">
                      {t('forumLanding.gamification.levelsCount')}
                    </div>
                    <div className="text-[9px] sm:text-[10px] text-muted-foreground truncate">
                      {t('forumLanding.gamification.levelsLabel')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-2 sm:p-2.5 rounded-lg bg-background/60">
                  <Flame className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <div className="text-base sm:text-lg font-bold text-foreground">
                      {t('forumLanding.gamification.clansCount')}
                    </div>
                    <div className="text-[9px] sm:text-[10px] text-muted-foreground truncate">
                      {t('forumLanding.gamification.clansLabel')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-2 sm:p-2.5 rounded-lg bg-background/60">
                  <Star className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <div className="text-base sm:text-lg font-bold text-foreground">
                      {t('forumLanding.gamification.seasons')}
                    </div>
                    <div className="text-[9px] sm:text-[10px] text-muted-foreground truncate">
                      {t('forumLanding.gamification.seasonsLabel')}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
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
                {article.title}
              </h3>
              
              <div className="flex items-center justify-between text-[10px] sm:text-xs text-muted-foreground mt-auto pt-2 sm:pt-3 border-t border-border/40">
                <span className="text-primary/80">{article.author}</span>
                <div className="flex items-center gap-2 sm:gap-3">
                  <span className="flex items-center gap-0.5 sm:gap-1">
                    <Clock className="w-2.5 sm:w-3 h-2.5 sm:h-3" />
                    {article.readTime} мин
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

      {/* Footer */}
      <footer className="container px-6 pb-10 sm:pb-10">
        <p className="text-xs sm:text-sm text-muted-foreground">
          {t('forumLanding.footer.text')}
        </p>
      </footer>
    </div>
  )
}
