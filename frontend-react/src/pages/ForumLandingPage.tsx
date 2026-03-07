import { useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate, Link } from 'react-router'
import { useAuthStore } from '@/stores/authStore'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { getLastRealmSlug } from '@/lib/realms'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { motion, AnimatePresence, useScroll, useTransform, useReducedMotion } from 'motion/react'
import { SplittingText } from '@/components/SplittingText'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Trophy,
  Code,
  ChatCircle,
  CaretRight,
  Clock,
  Eye,
  Star,
  Play,
  CircleNotch,
  ArrowClockwise,
  Flask,
  Heart,
  Palette,
  Newspaper,
  MegaphoneSimple,
  ChatsTeardrop,
  Laptop,
  DeviceMobile,
  Browsers,
} from '@phosphor-icons/react'
import { REALMS } from '@/lib/realms'

/**
 * Marquee tags: IT, Science, Life — keys match hub/hub-group slugs from migrations
 * (029 IT, 047 Science, 048 Life). Order: interleaved by realm so IT/Science/Life alternate.
 * i18n: forumLanding.marqueeTags.*
 */
const MARQUEE_IT: readonly string[] = [
  'frontend', 'backend', 'devops', 'cloud', 'javascript', 'python', 'go', 'rust', 'open-source', 'ai-ml', 'data-science', 'security', 'design', 'databases',
]
const MARQUEE_SCIENCE: readonly string[] = [
  'physics', 'mathematics', 'chemistry', 'biology', 'genetics', 'ecology', 'neuroscience', 'astrophysics', 'geology', 'climatology', 'medicine', 'astronomy', 'research',
]
const MARQUEE_LIFE: readonly string[] = [
  'travel', 'food-cooking', 'fitness', 'photography-hobby', 'books', 'personal-finance', 'parenting', 'pets', 'sports-outdoors', 'health-fitness', 'hobbies-creativity', 'recipes', 'nutrition',
]

/** Interleave IT, Science, Life (round-robin) so realms alternate in the marquee. */
const MARQUEE_TAG_KEYS = (() => {
  const maxLen = Math.max(MARQUEE_IT.length, MARQUEE_SCIENCE.length, MARQUEE_LIFE.length)
  const out: string[] = []
  for (let i = 0; i < maxLen; i++) {
    if (i < MARQUEE_IT.length) out.push(MARQUEE_IT[i])
    if (i < MARQUEE_SCIENCE.length) out.push(MARQUEE_SCIENCE[i])
    if (i < MARQUEE_LIFE.length) out.push(MARQUEE_LIFE[i])
  }
  return out as readonly string[]
})()

export default function ForumLandingPage() {
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const { t } = useTranslation()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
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

  /** CTA: go to last selected realm community or realm-picker if none. */
  const communityTarget = (() => {
    const slug = getLastRealmSlug()
    return slug ? `/${slug}/community` : '/realm-picker'
  })()

  const handleMainCTA = () => {
    navigate(communityTarget)
  }

  // Feature texts for cycling display
  const featureItems = [
    { key: 'card1', icon: ChatCircle, labelKey: 'forumLanding.features.card1.title' },
    { key: 'card2', icon: Trophy, labelKey: 'forumLanding.features.card2.title' },
    { key: 'markdown', icon: Code, labelKey: 'forumLanding.features.markdown.title' },
    { key: 'reputation', icon: Star, labelKey: 'forumLanding.features.reputation.title' },
  ]

  const [featureIndex, setFeatureIndex] = useState(0)
  const heroHeadingRef = useRef<HTMLHeadingElement>(null)
  const { scrollYProgress } = useScroll()
  // Parallax tilt: нет вращения на самом верху, заметный наклон при скролле, возвращаемся к 0 ближе к низу страницы.
  const heroCardRotateX = useTransform(
    scrollYProgress,
    [0, 0.15, 0.4, 0.7, 1],
    [0, -18, 0, 18, 0]
  )
  const heroCardRotateY = useTransform(
    scrollYProgress,
    [0, 0.2, 0.6, 1],
    [0, 12, -8, 0]
  )
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    const interval = setInterval(() => {
      setFeatureIndex((i) => (i + 1) % 4)
    }, 3500)
    return () => clearInterval(interval)
  }, [])

  // Focus H1 on mount so screen readers announce landing context (SPA route change).
  useEffect(() => {
    const el = heroHeadingRef.current
    if (!el) return
    const id = requestAnimationFrame(() => {
      el.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(id)
  }, [])

  const currentFeature = featureItems[featureIndex]
  const FeatureIcon = currentFeature.icon

  // Fewer tags on mobile for perf (less DOM, same marquee animation).
  const isMobile = useMediaQuery('(max-width: 767px)')
  const marqueeTagKeys = useMemo(
    () => (isMobile ? MARQUEE_TAG_KEYS.slice(0, 14) : MARQUEE_TAG_KEYS),
    [isMobile]
  )

  return (
    <div className="min-h-screen bg-background">
      <section className="relative overflow-hidden">
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-primary/3 rounded-full blur-2xl pointer-events-none hidden lg:block" aria-hidden />
        <div className="container px-6 pt-12 pb-16 sm:pt-16 sm:pb-16 lg:pt-20 lg:pb-20">
          <div className="grid lg:grid-cols-[1.1fr_1fr] gap-8 lg:gap-16 items-center">
            <div className="space-y-6 sm:space-y-6 max-w-xl">
              <h1
                ref={heroHeadingRef}
                tabIndex={-1}
                className="text-4xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.1] animate-hero-title-subtle focus:outline-none"
              >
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
                  <CaretRight size={16} weight="regular" className="ml-2 shrink-0 group-hover:translate-x-1 transition-transform duration-300" />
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

            <div className="hidden lg:flex lg:justify-center lg:w-full relative">
              <motion.div
                className="relative w-fit max-w-[320px]"
                style={{
                  ...(prefersReducedMotion ? {} : { rotateX: heroCardRotateX, rotateY: heroCardRotateY }),
                  transformPerspective: 1000,
                }}
              >
                <div className="absolute inset-0 -m-32 bg-primary/5 rounded-full blur-2xl opacity-60 pointer-events-none" aria-hidden />
                <Card className="relative overflow-hidden border border-border/60 bg-surface-subtle hover:border-primary/50 transition-all duration-300 shadow-lg max-lg:animate-none lg:animate-float-gentle">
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
                    <Badge variant="secondary" className="rounded text-[10px] px-1.5 py-0 bg-primary/5 text-primary hover:bg-primary/10">
                      {t('forumLanding.demoCard.tagRust')}
                    </Badge>
                    <Badge variant="secondary" className="rounded text-[10px] px-1.5 py-0 bg-primary/5 text-primary hover:bg-primary/10">
                      {t('forumLanding.demoCard.tagPerformance')}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border/50 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock size={12} weight="regular" className="shrink-0" />
                      <span>{t('forumLanding.demoCard.readTime')}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Eye size={12} weight="regular" className="shrink-0" />
                      <span>{t('forumLanding.demoCard.views')}</span>
                    </div>
                  </div>
                </div>
              </Card>
              </motion.div>
            </div>

          </div>
        </div>
      </section>

      <section className="border-t border-border/50 bg-background overflow-hidden py-3 sm:py-5" aria-hidden="true">
        <div className="flex animate-marquee gap-5 sm:gap-8 whitespace-nowrap">
          {[...marqueeTagKeys, ...marqueeTagKeys].map((key, i) => (
            <span
              key={`${key}-${i}`}
              className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors cursor-default"
            >
              <span className="w-1 sm:w-1.5 h-1 sm:h-1.5 rounded-full bg-primary/60" aria-hidden />
              {t(`forumLanding.marqueeTags.${key}`)}
            </span>
          ))}
        </div>
      </section>

      <section className="container px-6 py-14 sm:py-16 lg:py-20 border-t border-border/50" aria-labelledby="realms-heading">
        <h2 id="realms-heading" className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground mb-2 sm:mb-3">
          {t('forumLanding.realms.title')}
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-6 sm:mb-8 max-w-2xl">
          {t('forumLanding.realms.subtitle')}
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {REALMS.map((realm) => {
            const Icon =
              realm.slug === 'it'
                ? Code
                : realm.slug === 'science'
                  ? Flask
                  : Palette
            return (
              <Link
                key={realm.slug}
                to={`/${realm.slug}/community`}
                className="group flex flex-col rounded-[var(--radius-md)] border border-border/60 bg-surface-subtle p-4 sm:p-5 text-left hover:border-primary/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <Icon size={32} weight="regular" className="text-primary mb-3 shrink-0 sm:w-9 sm:h-9" aria-hidden />
                <h3 className="text-base sm:text-lg font-semibold text-foreground mb-1.5">
                  {t(`forumLanding.realms.${realm.slug}.title`)}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed flex-1">
                  {t(`forumLanding.realms.${realm.slug}.description`)}
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary group-hover:underline underline-offset-4">
                  {t('forumLanding.realms.explore')}
                  <CaretRight size={16} weight="regular" className="shrink-0 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="relative bg-surface-subtle border-t border-border/50 overflow-hidden" aria-labelledby="customization-heading">
        <div className="container relative px-6 py-14 sm:py-16 lg:py-20">
          <div className="max-w-2xl">
            <div className="flex items-start gap-3 sm:gap-4">
              <Palette size={32} weight="regular" className="text-primary shrink-0 mt-0.5 sm:w-9 sm:h-9" aria-hidden />
              <div>
                <h2 id="customization-heading" className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground mb-2 sm:mb-3">
                  {t('forumLanding.customization.title')}
                </h2>
                <p className="text-sm sm:text-base font-medium text-foreground mb-1.5">
                  {t('forumLanding.customization.subtitle')}
                </p>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {t('forumLanding.customization.description')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container px-6 py-14 sm:py-16 lg:py-20 border-t border-border/50" aria-labelledby="formats-heading">
        <h2 id="formats-heading" className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground mb-2 sm:mb-3">
          {t('forumLanding.formats.title')}
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-6 sm:mb-8 max-w-2xl">
          {t('forumLanding.formats.subtitle')}
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {[
            { key: 'articles', Icon: Newspaper },
            { key: 'blogs', Icon: MegaphoneSimple },
            { key: 'forums', Icon: ChatsTeardrop },
          ].map(({ key, Icon }) => (
            <div
              key={key}
              className="rounded-[var(--radius-md)] border border-border/60 bg-surface-subtle p-4 sm:p-5"
            >
              <Icon size={32} weight="regular" className="text-primary mb-3 shrink-0 sm:w-9 sm:h-9" aria-hidden />
              <h3 className="text-base sm:text-lg font-semibold text-foreground mb-1.5">
                {t(`forumLanding.formats.${key}.title`)}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {t(`forumLanding.formats.${key}.description`)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-border/50 bg-background" aria-labelledby="apps-heading">
        <div className="container px-6 py-14 sm:py-16 lg:py-20 space-y-4 sm:space-y-5">
          <div className="max-w-xl space-y-3 sm:space-y-4">
            <h2 id="apps-heading" className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground">
              {t('forumLanding.apps.title')}
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              {t('forumLanding.apps.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {[
              { key: 'desktop', Icon: Laptop },
              { key: 'mobile', Icon: DeviceMobile },
              { key: 'crossPlatform', Icon: Browsers },
            ].map(({ key, Icon }) => (
              <div
                key={key}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-surface-subtle px-3.5 py-1.5 text-xs sm:text-sm font-medium text-foreground"
              >
                <Icon size={16} weight="regular" className="text-primary shrink-0" aria-hidden />
                <span>{t(`forumLanding.apps.${key}.title`)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative bg-surface-subtle border-y border-border/50 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-primary/5 rounded-full blur-2xl opacity-60 pointer-events-none" aria-hidden />
        
        <div className="container relative px-6 py-14 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-[1.2fr_1fr] gap-8 lg:gap-12 items-center">
            <div className="relative w-full lg:max-w-none order-2 lg:order-1">
              <div className="relative w-full aspect-video rounded-[var(--radius-md)] overflow-hidden border border-border/60 bg-surface-subtle shadow-lg">
                {!videoPlaying ? (
                  <button
                    type="button"
                    onClick={() => setVideoPlaying(true)}
                    className="absolute inset-0 z-10 flex items-center justify-center bg-surface-subtle hover:bg-surface-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    aria-label={t('forumLanding.features.playVideo')}
                  >
                    <Play className="h-14 w-14 sm:h-16 sm:w-16 ml-1 fill-current text-primary transition-transform hover:scale-110" weight="fill" />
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
                      <ArrowClockwise size={16} weight="regular" className="shrink-0" />
                      {t('forumLanding.features.videoRetry')}
                    </button>
                  </div>
                ) : !videoLoaded ? (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-surface-subtle">
                    <CircleNotch className="h-10 w-10 animate-spin text-primary/60" aria-hidden />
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

            <div className="space-y-4 order-1 lg:order-2">
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground">
                {t('forumLanding.features.title')}
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {t('forumLanding.features.subtitle')}
              </p>
              
              <div className="flex min-h-[20px] items-center gap-3 pt-2">
                <FeatureIcon size={16} weight="regular" className="shrink-0 text-primary" />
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

      <section className="container px-6 py-16 sm:py-16 lg:py-20 border-t border-border/50">
        <div className="max-w-2xl">
          <h2 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold text-foreground mb-3 sm:mb-4">
            {t('forumLanding.finalCta.titlePrefix')}{' '}
            <span className="underline decoration-primary underline-offset-4 decoration-2">
              {t('forumLanding.finalCta.titleUnderline')}
            </span>
            {' '}
            <span className="text-primary">{t('forumLanding.finalCta.titleHighlight')}</span>
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground mb-5 sm:mb-6 max-w-lg block">
            {t('forumLanding.finalCta.description')}
          </p>
          <Button
            size="lg"
            className="h-11 sm:h-12 px-6 sm:px-8 text-sm sm:text-base w-full sm:w-auto group transition-all duration-300 ease-out hover:scale-[1.02] hover:shadow-lg hover:shadow-primary/25 active:scale-[0.98]"
            onClick={() =>
              isAuthenticated
                ? navigate(communityTarget)
                : navigate(`/auth?redirect=${encodeURIComponent(communityTarget)}`)
            }
            aria-label={t('forumLanding.finalCta.registerFree')}
          >
            {t('forumLanding.finalCta.registerFree')}
            <CaretRight size={16} weight="regular" className="ml-2 shrink-0 group-hover:translate-x-1 transition-transform duration-300" />
          </Button>
        </div>
      </section>

    </div>
  )
}
