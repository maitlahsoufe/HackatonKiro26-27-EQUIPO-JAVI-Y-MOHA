import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Icon from "@/components/Icon";
import { Link } from "@/i18n/navigation";

const HOW_IMAGES = ["/img/equipment.svg", "/img/prosthetic.svg", "/img/travel.svg", "/img/fees.svg"];
const AVATAR_COLORS = ["#2540d9", "#0b7a5a", "#c2410c"];

type Stat = { value: string; label: string };
type How = { title: string; text: string; alt: string };
type Impact = { amount: string; text: string };
type Story = { quote: string; name: string; role: string };
type Step = { title: string; text: string };
type Flow = { label: string; value: string };
type Faq = { q: string; a: string };
type Explore = { title: string; text: string; cta: string };
const EXPLORE_LINKS = ["/workshops", "/impact", "/foundations", "/centers", "/scholarships", "/stories"] as const;

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const p = await getTranslations("photos");
  const stats = t.raw("stats") as Stat[];
  const how = t.raw("how") as How[];
  const impact = t.raw("impact") as Impact[];
  const stories = t.raw("stories") as Story[];
  const steps = t.raw("steps") as Step[];
  const flow = t.raw("taxFlow") as Flow[];
  const faq = t.raw("faq") as Faq[];
  const trust = t.raw("trust") as string[];
  const easySteps = t.raw("easyRead.steps") as string[];
  const inclusion = t.raw("inclusionList") as string[];
  const explore = t.raw("explore") as Explore[];

  return (
    <div className="home">
      <section className="hero" aria-labelledby="home-title">
        <Image
          className="hero-bg"
          src="/img/hero-banner.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
        />
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">{t("eyebrow")}</p>
            <h1 id="home-title">{t("title")}</h1>
            <p className="lead">{t("lead")}</p>
            <div className="actions">
              <Link className="btn cta big" href="/donate">
                <Icon name="heart" /> {t("ctaDonate")}
              </Link>
              <Link className="btn ghost big" href="/volunteer">{t("ctaVolunteer")}</Link>
            </div>
            <ul className="trust">
              {trust.map((item) => (
                <li key={item}>
                  <Icon name="check" size={18} /> {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="easy-only" aria-labelledby="easy-title">
        <div className="container">
          <div className="easy-card">
            <h2 id="easy-title">{t("easyRead.title")}</h2>
            <ol>
              {easySteps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="stats-band" aria-labelledby="stats-title">
        <div className="container">
          <h2 id="stats-title" className="visually-hidden">{t("statsTitle")}</h2>
          <ul className="stats">
            {stats.map((s) => (
              <li key={s.label}>
                <span className="stat-value">{s.value}</span>
                <span className="stat-label">{s.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="how-title">
        <div className="container">
          <header className="section-head">
            <h2 id="how-title">{t("howTitle")}</h2>
            <p>{t("howLead")}</p>
          </header>
          <div className="cards">
            {how.map((item, i) => (
              <article className="feature" key={item.title}>
                <Image src={HOW_IMAGES[i]} alt={item.alt} width={480} height={320} unoptimized />
                <div className="feature-body">
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section tinted" aria-labelledby="impact-title">
        <div className="container">
          <header className="section-head">
            <h2 id="impact-title">{t("impactTitle")}</h2>
            <p>{t("impactLead")}</p>
          </header>
          <ul className="impact">
            {impact.map((i) => (
              <li key={i.amount}>
                <span className="impact-amount">{i.amount} €</span>
                <span className="impact-text">{i.text}</span>
                <Link className="btn cta" href={{ pathname: "/donate", query: { amount: i.amount } }}>
                  {t("impactCta", { amount: i.amount })}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="steps-title">
        <div className="container">
          <header className="section-head">
            <h2 id="steps-title">{t("stepsTitle")}</h2>
          </header>
          <ol className="steps">
            {steps.map((s) => (
              <li key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="tax" aria-labelledby="tax-title">
        <div className="container tax-grid">
          <div>
            <h2 id="tax-title">{t("taxTitle")}</h2>
            <p>{t("taxText")}</p>
            <p className="small-light tax-note">{t("taxNote")}</p>
          </div>
          <ul className="flow">
            {flow.map((f) => (
              <li key={f.label}>
                <span className="flow-label">{f.label}</span>
                <span className="flow-value">{f.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section inclusion" aria-labelledby="inclusion-title">
        <div className="container narrow center">
          <h2 id="inclusion-title">{t("inclusionTitle")}</h2>
          <p>{t("inclusionText")}</p>
          <Image
            className="photo-frame photo-wide"
            src="/img/photo-street-football.jpg"
            alt={p("streetFootball")}
            width={657}
            height={456}
            sizes="(min-width: 48rem) 40rem, 90vw"
          />
          <ul className="inclusion-list">
            {inclusion.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
          <Link className="btn" href="/workshops">{t("inclusionCta")}</Link>
        </div>
      </section>

      <section className="section" aria-labelledby="explore-title">
        <div className="container">
          <header className="section-head">
            <h2 id="explore-title">{t("exploreTitle")}</h2>
          </header>
          <div className="explore">
            {explore.map((e, i) => (
              <Link key={e.title} href={EXPLORE_LINKS[i]}>
                <h3>{e.title}</h3>
                <p>{e.text}</p>
                <span className="more">{e.cta} →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section stories-section optional" aria-labelledby="stories-title">
        <div className="container">
          <header className="section-head">
            <h2 id="stories-title">{t("storiesTitle")}</h2>
          </header>
          <div className="cards">
            {stories.map((s, i) => (
              <figure className="story" key={s.name}>
                <Icon name="quote" size={32} />
                <blockquote>{s.quote}</blockquote>
                <figcaption>
                  <span className="avatar" style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }} aria-hidden="true">
                    {s.name.charAt(0)}
                  </span>
                  <span>
                    <strong>{s.name}</strong>
                    <br />
                    <span className="muted">{s.role}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="center">
            <Link className="btn secondary" href="/stories">{t("storiesMore")}</Link>
          </p>
        </div>
      </section>

      <section className="volunteer optional" aria-labelledby="vol-title">
        <div className="container volunteer-grid">
          <Image
            className="photo-frame"
            src="/img/photo-coach.jpg"
            alt={p("coach")}
            width={576}
            height={384}
            sizes="(min-width: 52rem) 32rem, 90vw"
          />
          <div>
            <h2 id="vol-title">{t("volunteerTitle")}</h2>
            <p>{t("volunteerText")}</p>
            <Link className="btn cta big" href="/volunteer">
              {t("ctaVolunteer")} <Icon name="arrow" />
            </Link>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="faq-title">
        <div className="container narrow">
          <header className="section-head">
            <h2 id="faq-title">{t("faqTitle")}</h2>
          </header>
          <div className="faq">
            {faq.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="final" aria-labelledby="final-title">
        <div className="container">
          <h2 id="final-title">{t("finalTitle")}</h2>
          <p>{t("finalText")}</p>
          <Link className="btn cta big" href="/donate">
            <Icon name="heart" /> {t("ctaDonate")}
          </Link>
        </div>
      </section>
    </div>
  );
}
