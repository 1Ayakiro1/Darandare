import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { useAuthStore } from '@/stores/authStore'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { motion, AnimatePresence } from 'motion/react'
import { SiteHeader } from '@/components/SiteHeader'
import { SplittingText } from '@/components/SplittingText'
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
  Star,
  Play,
  Loader2,
  RotateCcw,
} from 'lucide-react'

const TECH_TAG_KEYS = [
  'react', 'typescript', 'nextjs', 'tailwind', 'nodejs',
  'python', 'go', 'rust', 'docker', 'kubernetes',
  'postgresql', 'redis', 'graphql', 'restapi', 'websocket',
  'aiml', 'devops', 'cloud', 'microservices', 'systemdesign',
  'git', 'linux', 'cicd', 'testing', 'security',
  'frontend', 'backend', 'fullstack', 'mobile', 'gamedev',
  'blockchain', 'iot', 'ar', 'vr', 'quantum',
  'agile', 'scrum', 'opensource', 'api', 'database',
] as const

export default function ForumLandingPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const seoTitle = t('forumLanding.seo.title')
  const seoDescription = t('forumLanding.seo.description')
  // Video loads only on Play click — zero requests until user interacts
  const [videoPlaying, setVideoPlaying] = useState(false)
  const [videoLoaded, setVideoLoaded] = useState(false)
  const [videoError, setVideoError] = useState(false)
  const [videoKey, setVideoKey] = useState(0)

  const handleVideoRetry = () => {
    setVideoError(false)
    setVideoLoaded(false)
    setVideoPlaying(false)
    setVideoKey((k) => k + 1)
  }

  const handleMainCTA = () => {
    navigate('/community/articles')
  }

  // Feature texts for cycling display
  const featureItems = [
    { key: 'card1', icon: MessageSquare, labelKey: 'forumLanding.features.card1.title' },
    { key: 'card2', icon: Trophy, labelKey: 'forumLanding.features.card2.title' },
    { key: 'markdown', icon: Code, labelKey: 'forumLanding.features.markdown.title' },
    { key: 'reputation', icon: Star, labelKey: 'forumLanding.features.reputation.title' },
  ]

  const [featureIndex, setFeatureIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setFeatureIndex((i) => (i + 1) % 4)
    }, 3500)
    return () => clearInterval(interval)
  }, [])

  const currentFeature = featureItems[featureIndex]
  const FeatureIcon = currentFeature.icon

  // Tech marquee — fewer items on mobile for perf
  const isMobile = useMediaQuery('(max-width: 767px)')
  const techTagKeys = useMemo(
    () =>
      isMobile
        ? TECH_TAG_KEYS.slice(0, 12)
        : TECH_TAG_KEYS,
    [isMobile]
  )

  const canonicalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${location.pathname}`
      : ''

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription} />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:type" content="website" />
        {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      </Helmet>
      <SiteHeader transparent />

      {/* Hero Section - Asymmetric */}
      <section className="relative overflow-hidden">
        {/* Subtle background decoration — blur-2xl for perf on mobile */}
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-primary/3 rounded-full blur-2xl pointer-events-none hidden lg:block" />
        
        <div className="container px-6 pt-12 pb-16 sm:pt-16 sm:pb-16 lg:pt-20 lg:pb-20">
          <div className="grid lg:grid-cols-[1.1fr_1fr] gap-8 lg:gap-16 items-center">
            {/* Left: Text content — words split for perf (chars = 35+ spans, words = ~5) */}
            <div className="space-y-6 sm:space-y-6 max-w-xl">
              <h1 className="text-4xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.1] animate-hero-title-subtle">
                <SplittingText
                  as="span"
                  split="chars"
                  staggerDelay={0.05}
                  delayUntilInView={false}
                  className="block"
                >
                  {t('forumLanding.hero.title')}
                </SplittingText>
              </h1>

              <SplittingText
                as="p"
                split="words"
                staggerDelay={0.05}
                delayUntilInView={false}
                className="text-base sm:text-lg lg:text-xl text-muted-foreground leading-relaxed"
              >
                {t('forumLanding.hero.description')}
              </SplittingText>

              <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 pt-1 sm:pt-2">
                <Button
                  size="lg"
                  className="text-sm sm:text-base px-5 sm:px-6 h-11 sm:h-12 w-full sm:w-auto group transition-all duration-300 ease-out hover:scale-[1.02] hover:shadow-lg hover:shadow-primary/25 active:scale-[0.98]"
                  onClick={handleMainCTA}
                  aria-label={t('forumLanding.hero.startFree')}
                >
                  {t('forumLanding.hero.startFree')}
                  <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="text-sm sm:text-base px-5 sm:px-6 h-11 sm:h-12 w-full sm:w-auto"
                  onClick={() => navigate('/pricing')}
                  aria-label={t('forumLanding.hero.pricing')}
                >
                  {t('forumLanding.hero.pricing')}
                </Button>
              </div>
            </div>

            {/* Right: Article card preview - compact, centered in column */}
            <div className="hidden lg:flex lg:justify-center lg:w-full relative">
              <div className="relative w-fit max-w-[320px]">
                {/* Background glow — blur-2xl for perf; float disabled on mobile */}
                <div className="absolute inset-0 -m-32 bg-primary/5 rounded-full blur-2xl opacity-60 pointer-events-none" aria-hidden="true" />
                <Card className="relative overflow-hidden border border-border/60 bg-surface-subtle hover:border-primary/50 transition-all duration-300 transform rotate-1 hover:rotate-0 shadow-lg max-lg:animate-none lg:animate-float-gentle">
                {/* Preview image placeholder - smaller */}
                <div className="relative w-full overflow-hidden border-b border-border/50 bg-muted/30">
                  <div className="aspect-[16/10] w-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10">
                    <img
                      src="/aetheris_logo.svg"
                      alt=""
                      className="h-24 w-24 sm:h-28 sm:w-28 invert dark:invert-0 opacity-60"
                      aria-hidden
                    />
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
                  <h2 className="text-base font-semibold tracking-tight text-foreground leading-snug line-clamp-2">
                    {t('forumLanding.demoCard.title')}
                    <span className="inline-block w-[0.6ch] shrink-0" aria-hidden />
                    <span className="inline-block w-[2px] h-[1em] bg-foreground align-middle animate-[caret-blink_1s_infinite]" />
                  </h2>

                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <div className="w-4 h-4 rounded-full bg-gradient-to-br from-primary/50 to-primary/20 flex items-center justify-center text-[8px] font-medium text-primary-foreground">
                        G
                      </div>
                      <span className="font-medium">{t('forumLanding.demoCard.author')}</span>
                    </div>
                    <span className="text-muted-foreground/50">·</span>
                    <span>{t('forumLanding.demoCard.timeAgo')}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Badge variant="secondary" className="rounded text-[10px] px-1.5 py-0 bg-primary/10 text-primary">
                      {t('forumLanding.demoCard.tagRust')}
                    </Badge>
                    <Badge variant="secondary" className="rounded text-[10px] px-1.5 py-0 bg-primary/10 text-primary">
                      {t('forumLanding.demoCard.tagPerformance')}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border/50 text-[11px] text-muted-foreground">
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
      <section className="border-y border-border/50 bg-muted/20 overflow-hidden py-3 sm:py-5">
        <div className="flex animate-marquee gap-5 sm:gap-8 whitespace-nowrap">
          {[...techTagKeys, ...techTagKeys].map((key, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors cursor-default"
            >
              <span className="w-1 sm:w-1.5 h-1 sm:h-1.5 rounded-full bg-primary/60" />
              {t(`forumLanding.techTags.${key}`)}
            </span>
          ))}
        </div>
      </section>


      {/* Features - Video demo section */}
      <section className="relative bg-surface-subtle border-y border-border/50 overflow-hidden">
        {/* Glow — blur-2xl for perf */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-primary/5 rounded-full blur-2xl opacity-60 pointer-events-none" />
        
        <div className="container relative px-6 py-14 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-[1.2fr_1fr] gap-8 lg:gap-12 items-center">
            {/* Left - Video: Play button until click, then load YouTube (zero requests until Play) */}
            <div className="relative w-full lg:max-w-none order-2 lg:order-1">
              <div className="relative w-full aspect-video rounded-[var(--radius-md)] overflow-hidden border border-border/60 bg-surface-subtle shadow-lg">
                {!videoPlaying ? (
                  <button
                    type="button"
                    onClick={() => setVideoPlaying(true)}
                    className="absolute inset-0 z-10 flex items-center justify-center bg-surface-subtle hover:bg-surface-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    aria-label={t('forumLanding.features.playVideo')}
                  >
                    <Play className="h-14 w-14 sm:h-16 sm:w-16 ml-1 fill-current text-primary transition-transform hover:scale-110" strokeWidth={0} />
                  </button>
                ) : videoError ? (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-surface-subtle p-4">
                    <p className="text-sm text-muted-foreground text-center">
                      {t('forumLanding.features.videoError')}
                    </p>
                    <button
                      type="button"
                      onClick={handleVideoRetry}
                      className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] text-sm text-primary hover:text-primary/80 hover:underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      aria-label={t('forumLanding.features.videoRetry')}
                    >
                      <RotateCcw className="h-4 w-4 shrink-0" />
                      {t('forumLanding.features.videoRetry')}
                    </button>
                  </div>
                ) : !videoLoaded ? (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-surface-subtle">
                    <Loader2 className="h-10 w-10 animate-spin text-primary/60" aria-hidden />
                    <span className="text-sm font-medium text-muted-foreground">
                      {t('forumLanding.features.videoLoading')}
                    </span>
                  </div>
                ) : null}
                {videoPlaying && !videoError && (
                  <iframe
                    key={videoKey}
                    src="https://www.youtube.com/embed/HD9I4L5klGo?autoplay=1"
                    title="Aetheris Demo"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${videoLoaded ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                    onLoad={() => setVideoLoaded(true)}
                    onError={() => setVideoError(true)}
                  />
                )}
              </div>
            </div>

            {/* Right - Text */}
            <div className="space-y-4 order-1 lg:order-2">
              <SplittingText
                as="h2"
                split="words"
                staggerDelay={0.05}
                className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground"
              >
                {t('forumLanding.features.title')}
              </SplittingText>
              <SplittingText
                as="p"
                split="words"
                staggerDelay={0.04}
                className="text-sm sm:text-base text-muted-foreground leading-relaxed"
              >
                {t('forumLanding.features.subtitle')}
              </SplittingText>
              
              {/* Feature list - single line with cycling text animation */}
              <div className="flex min-h-[20px] items-center gap-3 pt-2">
                <FeatureIcon className="w-4 h-4 shrink-0 text-primary" />
                <div className="relative min-w-0 flex-1 overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={currentFeature.key}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.3 }}
                      className="block text-sm text-foreground"
                    >
                      {t(currentFeature.labelKey)}
                    </motion.span>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA - left aligned */}
      <section className="container px-6 py-16 sm:py-16 lg:py-20 border-t border-border/50">
        <div className="max-w-2xl">
          <h2 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold text-foreground mb-3 sm:mb-4">
            <SplittingText split="words" staggerDelay={0.04}>
              {t('forumLanding.finalCta.titlePrefix')}
            </SplittingText>
            <span className="underline decoration-primary underline-offset-4 decoration-2">
              <SplittingText split="words" staggerDelay={0.04}>
                {t('forumLanding.finalCta.titleUnderline')}
              </SplittingText>
            </span>
            {' '}
            <SplittingText split="words" staggerDelay={0.04} className="text-primary">
              {t('forumLanding.finalCta.titleHighlight')}
            </SplittingText>
          </h2>
          <SplittingText
            as="p"
            split="words"
            staggerDelay={0.03}
            className="text-sm sm:text-base text-muted-foreground mb-5 sm:mb-6 max-w-lg block"
          >
            {t('forumLanding.finalCta.description')}
          </SplittingText>
          <Button
            size="lg"
            className="h-11 sm:h-12 px-6 sm:px-8 text-sm sm:text-base w-full sm:w-auto group transition-all duration-300 ease-out hover:scale-[1.02] hover:shadow-lg hover:shadow-primary/25 active:scale-[0.98]"
            onClick={() =>
              isAuthenticated
                ? navigate('/community/articles')
                : navigate('/auth?redirect=/community/articles')
            }
            aria-label={t('forumLanding.finalCta.registerFree')}
          >
            {t('forumLanding.finalCta.registerFree')}
            <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
          </Button>
        </div>
      </section>

    </div>
  )
}
