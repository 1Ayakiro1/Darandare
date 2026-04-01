import { useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate, Link } from 'react-router'
import { useAuthStore } from '@/stores/authStore'
import { getLastRealmSlug } from '@/lib/realms'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { motion, AnimatePresence, useScroll, useTransform, useReducedMotion } from 'motion/react'
import { SplittingText } from '@/components/SplittingText'
import { LightRays } from '@/components/magicui/light-rays'
import { ShimmerButton } from '@/components/magicui/shimmer-button'
import { Marquee } from '@/components/magicui/marquee'
import { MagicCard } from '@/components/magicui/magic-card'
import { HeroVideoDialog } from '@/components/magicui/hero-video-dialog'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import { Button } from '@/components/ui/button'
import {
  Trophy,
  Code,
  ChatCircle,
  CaretRight,
  Star,
  Flask,
  Palette,
  Newspaper,
  MegaphoneSimple,
  ChatsTeardrop,
  Laptop,
  DeviceMobile,
  Browsers,
} from '@phosphor-icons/react'
import { REALMS } from '@/lib/realms'
import { SiteFooter } from '@/components/SiteFooter'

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
  const { t } = useTranslation()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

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
    [0, -35, 0, 35, 0]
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
        <LightRays
          className={cn('inset-0')}
          count={7}
          blur={40}
          speed={8}
        />
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-primary/3 rounded-full blur-2xl pointer-events-none hidden lg:block" aria-hidden />
        <div className="container relative z-10 px-6 pt-12 pb-16 sm:pt-16 sm:pb-16 lg:pt-20 lg:pb-20">
          <div className="grid lg:grid-cols-1 gap-8 lg:gap-16 items-center">
            <div className="space-y-6 sm:space-y-6 max-w-2xl mx-auto text-left sm:text-center">
              <h1
                ref={heroHeadingRef}
                tabIndex={-1}
                className="text-4xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.1] focus:outline-none"
              >
                {t('forumLanding.hero.title')}
              </h1>

              <SplittingText
                as="p"
                split="words"
                staggerDelay={0.05}
                delayUntilInView={false}
                className="text-base sm:text-lg lg:text-xl text-muted-foreground leading-relaxed sm:max-w-2xl sm:mx-auto lg:max-w-3xl lg:mx-auto"
              >
                {t('forumLanding.hero.description')}
              </SplittingText>

              <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 pt-1 sm:pt-2 sm:justify-center lg:justify-center lg:max-w-md lg:mx-auto">
                <ShimmerButton
                  className="text-sm sm:text-base px-5 sm:px-6 h-11 sm:h-12 w-full sm:w-auto font-medium"
                  borderRadius="var(--radius-md)"
                  onClick={handleMainCTA}
                  aria-label={t('forumLanding.hero.startFree')}
                >
                  <span className="flex items-center text-primary-foreground font-semibold">
                    {t('forumLanding.hero.startFree')}
                    <CaretRight size={16} weight="bold" className="ml-2 shrink-0 group-hover:translate-x-1 transition-transform duration-300" />
                  </span>
                </ShimmerButton>
                <Button
                  size="lg"
                  variant="outline"
                  className="text-sm sm:text-base px-5 sm:px-6 h-11 sm:h-12 min-h-[44px] sm:min-h-[48px] w-full sm:w-auto flex items-center justify-center"
                  onClick={() => navigate('/pricing')}
                  aria-label={t('forumLanding.hero.pricing')}
                >
                  {t('forumLanding.hero.pricing')}
                </Button>
              </div>
            </div>

          </div>
        </div>
      </section>

      <section className="border-t border-border/50 bg-background overflow-hidden py-3 sm:py-5 relative" aria-hidden="true">
        <Marquee pauseOnHover className="[--gap:2rem] sm:[--gap:3rem]">
          {marqueeTagKeys.map((key) => (
            <span
              key={key}
              className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors cursor-default"
            >
              <span className="w-1 sm:w-1.5 h-1 sm:h-1.5 rounded-full bg-primary/60" aria-hidden />
              {t(`forumLanding.marqueeTags.${key}`)}
            </span>
          ))}
        </Marquee>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-background"></div>
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-background"></div>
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
              <MagicCard
                key={realm.slug}
                className="group border-0 bg-surface-subtle shadow-none transition-colors hover:bg-surface-hover/60"
                gradientOpacity={0.15}
              >
                <Link
                  to={`/${realm.slug}/community`}
                  className="flex flex-col h-full w-full p-4 sm:p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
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
              </MagicCard>
            )
          })}
        </div>
      </section>

      <section className="relative bg-surface-subtle overflow-hidden" aria-labelledby="customization-heading">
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
            <MagicCard
              key={key}
              className="border-0 bg-surface-subtle shadow-none transition-colors hover:bg-surface-hover/60 p-4 sm:p-5"
              gradientOpacity={0.15}
            >
              <Icon size={32} weight="regular" className="text-primary mb-3 shrink-0 sm:w-9 sm:h-9" aria-hidden />
              <h3 className="text-base sm:text-lg font-semibold text-foreground mb-1.5">
                {t(`forumLanding.formats.${key}.title`)}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {t(`forumLanding.formats.${key}.description`)}
              </p>
            </MagicCard>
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
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-surface-subtle px-3.5 py-1.5 text-xs sm:text-sm font-medium text-foreground"
              >
                <Icon size={16} weight="regular" className="text-primary shrink-0" aria-hidden />
                <span>{t(`forumLanding.apps.${key}.title`)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative bg-surface-subtle overflow-hidden">
        <div className="container relative px-6 py-14 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-[1.2fr_1fr] gap-8 lg:gap-12 items-center">
            <div className="relative w-full lg:max-w-none order-2 lg:order-1">
              <HeroVideoDialog
                className="w-full"
                animationStyle="from-center"
                videoSrc="https://www.youtube.com/embed/HD9I4L5klGo?autoplay=1"
                thumbnailSrc="https://img.youtube.com/vi/HD9I4L5klGo/maxresdefault.jpg"
                thumbnailAlt="Darandare Demo"
              />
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

      <SiteFooter />
    </div>
  )
}
