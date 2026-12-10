"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import en from "@/messages/en.json";
import si from "@/messages/si.json";
import ta from "@/messages/ta.json";
import { brewFrames, journey, locales, media, whyFrames, type Locale } from "@/lib/content";
import { stagePosition, stageProgress } from "@/lib/camera";
import { JourneyCanvas, type CameraState } from "./journey-canvas";

const bundles = { en, si, ta };
const brewSteps = ["a", "b", "c", "d", "e"] as const;
const whySteps = ["a", "b", "c", "d", "e", "f"] as const;
const number = (value: number) => String(value).padStart(2, "0");

export function SabraSite({ motionFootage }: { motionFootage: boolean }) {
  const [locale, setLocale] = useState<Locale>("en");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("sabra-language");
      if (locales.includes(saved as Locale)) setLocale(saved as Locale);
    } catch { /* Language switching works without storage. */ }
  }, []);

  function selectLocale(value: Locale) {
    setLocale(value);
    try { localStorage.setItem("sabra-language", value); } catch { /* Storage is optional. */ }
  }

  useEffect(() => { document.documentElement.lang = locale; }, [locale]);

  return (
    <NextIntlClientProvider locale={locale} messages={bundles[locale]} timeZone="Asia/Colombo">
      <SiteContent locale={locale} onLocale={selectLocale} motionFootage={motionFootage} />
    </NextIntlClientProvider>
  );
}

function SiteContent({ locale, onLocale, motionFootage }: {
  locale: Locale; onLocale: (locale: Locale) => void; motionFootage: boolean;
}) {
  const t = useTranslations();
  const camera = useRef<CameraState>({ position: 0, time: 0 });
  const mainSequence = useRef<HTMLElement>(null);
  const brewSequence = useRef<HTMLElement>(null);
  const whySequence = useRef<HTMLElement>(null);
  const tracks = useRef<Record<string, ScrollTrigger>>({});
  const lenis = useRef<Lenis | null>(null);
  const [scene, setScene] = useState(0);
  const [brew, setBrew] = useState(0);
  const [why, setWhy] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const scroll = reduced ? null : new Lenis({ duration: .8, smoothWheel: true, anchors: true });
    lenis.current = scroll;
    const frame = (time: number) => scroll?.raf(time * 1000);
    if (scroll) {
      scroll.on("scroll", () => ScrollTrigger.update());
      gsap.ticker.add(frame);
    }

    const scoped = gsap.context(() => {
      function track(element: HTMLElement | null, key: string, steps: number,
        current: (step: number) => void, continuous?: (position: number) => void) {
        if (!element) return;
        function update(self: ScrollTrigger) {
          const position = stagePosition(self.progress, steps);
          continuous?.(position);
          current(Math.min(steps - 1, Math.floor(position + .32)));
        }
        tracks.current[key] = ScrollTrigger.create({
          trigger: element,
          start: "top top",
          end: "bottom bottom",
          onUpdate: update,
          onRefresh: update,
        });
      }
      track(mainSequence.current, "journey", journey.length, setScene, (position) => {
        camera.current.position = position;
      });
      track(brewSequence.current, "brew", brewSteps.length, setBrew);
      track(whySequence.current, "why", whySteps.length, setWhy);
    });

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh, { once: true });
    ScrollTrigger.refresh();
    return () => {
      window.removeEventListener("load", refresh);
      gsap.ticker.remove(frame);
      scroll?.destroy();
      lenis.current = null;
      scoped.revert();
      tracks.current = {};
    };
  }, [reduced]);

  function jump(key: string, index: number, count: number) {
    const track = tracks.current[key];
    if (!track) return;
    const top = Math.ceil(track.start + stageProgress(index, count) * (track.end - track.start));
    if (lenis.current) lenis.current.scrollTo(top, { duration: .9 });
    else window.scrollTo({ top, behavior: "instant" });
  }

  const opening = scene === 0;
  const sceneTitle = opening ? t("opening.title") : t("journey." + journey[scene].key);
  const brewStep = brewSteps[brew];
  const whyStep = whySteps[why];

  return (
    <>
      <a href="#shop" className="skip">{t("site.skip")}</a>
      <label className="language-picker">
        <span className="sr-only">{t("site.language")}</span>
        <select id="language-select" value={locale} onChange={(event) => onLocale(event.target.value as Locale)}>
          <option value="en" lang="en">English</option>
          <option value="si" lang="si">සිංහල</option>
          <option value="ta" lang="ta">தமிழ்</option>
        </select>
      </label>
      <main>
        <section className="journey-track" ref={mainSequence} aria-label={t("site.journey")}>
          <h1 className="sr-only">{t("opening.title")}</h1>
          <div className="sticky-frame journey-stage">
            <JourneyCanvas camera={camera} paused={paused} reduced={reduced} motionFootage={motionFootage} />
            <div className="journey-scrim" />
            <header className="journey-header">
              <div className="wordmark">
                <img width="60" height="58" src={media("sabra-diamond")} alt="" />
                <div><strong>SABRA</strong><small>CEYLON TEA</small></div>
              </div>
              <span className="origin-label">{t("site.origin")}</span>
            </header>
            <div className={opening ? "journey-copy hero-copy" : "journey-copy scene-copy"} key={scene}>
              {opening || scene === 10 ? <img src={media("sabra-diamond")} width="90" height="87" alt="" /> : null}
              {opening && <p className="eyebrow">{t("opening.kicker")}</p>}
              <h2>{sceneTitle}</h2>
              {opening && <p className="tagline">{t("opening.subtitle")}</p>}
            </div>
            <p className="counter journey-counter" aria-live="off">{number(scene + 1)} / {journey.length}</p>
            <span className="scroll-label">{t("site.explore")}</span>
            <button type="button" className="motion-button" aria-label={paused ? t("site.play") : t("site.pause")}
              aria-pressed={paused} onClick={() => setPaused((value) => !value)} hidden={reduced}>
              <span aria-hidden="true" className={paused ? "play-icon" : "pause-icon"} />
            </button>
            <nav className="journey-nav" aria-label={t("site.journey")}>
              {journey.map(({ key }, index) => (
                <button key={key} type="button" aria-current={scene === index ? "step" : undefined}
                  aria-label={index === 0 ? t("opening.kicker") : t("journey." + key)}
                  onClick={() => jump("journey", index, journey.length)}>
                  <span />
                </button>
              ))}
            </nav>
          </div>
        </section>

        <section id="shop" className="section-shell shop" tabIndex={-1} aria-labelledby="shop-title">
          <div className="product-frame">
            <img src={media("pack-front")} alt="SABRA Black Tea — 100 g" width="686" height="975"
              loading="lazy" decoding="async" />
          </div>
          <div className="shop-copy">
            <p className="eyebrow">SABRA CEYLON TEA</p>
            <h2 id="shop-title">{t("shop.title")}</h2>
            <h3>{t("shop.product")}</h3>
            <p className="muted" lang="si">කළු තේ <span lang="en">·</span> <span lang="ta">கருப்பு தேநீர்</span></p>
            <dl className="product-specs">
              <div><dt>{t("shop.grade")}</dt><dd>{t("shop.pending")}</dd></div>
              <div><dt>{t("shop.origin")}</dt><dd>{t("shop.region")}</dd></div>
              <div><dt>{t("shop.weight")}</dt><dd>100 g</dd></div>
              <div><dt>{t("shop.stock")}</dt><dd>{t("shop.pending")}</dd></div>
            </dl>
            <p className="price"><strong>{t("shop.price")}</strong> {t("shop.pending")}</p>
            <a href="#order" className="gold-button">{t("shop.order")}</a>
            <p className="muted note">{t("shop.note")}</p>
          </div>
        </section>

        <section id="brew" ref={brewSequence} className="brew-track" aria-labelledby="brew-title">
          <div className="sticky-frame brew-stage">
            <div className="section-shell brew-inner">
              <header>
                <p className="eyebrow">{t("brew.kicker")}</p>
                <h2 id="brew-title">{t("brew.title")}</h2>
                <p className="muted">{t("brew.intro")}</p>
              </header>
              <div className="brew-card">
                <div className="brew-photo">
                  {brewFrames.map((frame, index) => <img key={frame} alt="" src={media(frame)}
                    width="510" height="510" loading="lazy" decoding="async" data-active={index === brew} />)}
                </div>
                <div className="brew-copy">
                  <p className="eyebrow">{t("brew.stage")}</p>
                  <p className="counter">{number(brew + 1)} / {number(brewSteps.length)}</p>
                  <div key={brewStep} className="story-copy">
                    <h3>{t("brew.steps." + brewStep + ".title")}</h3>
                    <p>{t("brew.steps." + brewStep + ".text")}</p>
                  </div>
                  <div className="step-selector" role="group" aria-label={t("brew.title")}>
                    {brewSteps.map((step, index) => <button key={step} type="button"
                      aria-label={t("brew.steps." + step + ".title")} aria-current={index === brew ? "step" : undefined}
                      onClick={() => jump("brew", index, brewSteps.length)}><span>{index + 1}</span></button>)}
                  </div>
                  <p className="muted hint">{t("site.next")}</p>
                </div>
              </div>
              <p className="muted storage"><strong>{t("brew.storage")}</strong> {t("brew.storageNote")}</p>
            </div>
          </div>
        </section>

        <section id="why" ref={whySequence} className="why-track" aria-labelledby="why-title">
          <div className="sticky-frame why-stage">
            <div className="why-photos" aria-hidden="true">
              {whyFrames.map((frame, index) => <img key={frame} alt="" src={media(frame)} width="885" height="293"
                loading="lazy" decoding="async" data-active={index === why} />)}
            </div>
            <div className="section-shell why-inner">
              <header>
                <h2 id="why-title">{t("why.title")}</h2>
                <p className="eyebrow">{t("why.kicker")}</p>
              </header>
              <div className="why-story">
                <p className="counter">{number(why + 1)} / {number(whySteps.length)}</p>
                <div key={whyStep} className="story-copy">
                  <p className="eyebrow">{t("why.stories." + whyStep + ".tag")}</p>
                  <h3>{t("why.stories." + whyStep + ".title")}</h3>
                  <p>{t("why.stories." + whyStep + ".text")}</p>
                </div>
                <p className="muted hint">{t("site.discover")}</p>
              </div>
              <div className="why-controls" role="group" aria-label={t("why.title")}>
                {whySteps.map((step, index) => <button key={step} type="button"
                  aria-current={index === why ? "step" : undefined} onClick={() => jump("why", index, whySteps.length)}>
                  {t("why.stories." + step + ".tag")}
                </button>)}
              </div>
            </div>
          </div>
        </section>

        <OrderForm />
        <section id="contact" className="section-shell after-section" aria-labelledby="contact-title">
          <h2 id="contact-title">{t("contact.title")}</h2>
          <p className="muted">{t("contact.note")}</p>
        </section>
      </main>

      <footer className="section-shell site-footer">
        <img src={media("sabra-diamond")} alt="" width="88" height="85" loading="lazy" decoding="async" />
        <p className="footer-title">SABRA CEYLON TEA</p>
        <p className="muted">{t("site.origin")}</p>
        <p className="footer-tagline">{t("opening.subtitle")}</p>
        <small className="muted">© {new Date().getUTCFullYear()} Sabra Ceylon Tea.</small>
      </footer>
    </>
  );
}

function OrderForm() {
  const t = useTranslations("order");
  const [result, setResult] = useState<{ reference: string; whatsappUrl?: string }>();
  const [status, setStatus] = useState<"idle" | "saving" | "invalid" | "limited" | "unavailable">("idle");
  const pending = useRef(false);
  const request = useRef<{ id: string; payload: string } | undefined>(undefined);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = new FormData(event.currentTarget);
    const payload = JSON.stringify({
      name: form.get("name"), phone: form.get("phone"), quantity: Number(form.get("quantity")),
      address: form.get("address"), website: form.get("website"),
    });
    request.current = request.current?.payload === payload ? request.current : { id: crypto.randomUUID(), payload };
    pending.current = true;
    setStatus("saving");
    setResult(undefined);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": request.current.id },
        body: payload,
      });
      if (!response.ok) {
        setStatus(response.status === 400 ? "invalid" : response.status === 429 ? "limited" : "unavailable");
        return;
      }
      setResult(await response.json());
      setStatus("idle");
    } catch {
      setStatus("unavailable");
    } finally {
      pending.current = false;
    }
  }

  return (
    <section id="order" className="section-shell after-section order-section" aria-labelledby="order-title">
      <div>
        <h2 id="order-title">{t("title")}</h2>
        <p>{t("intro")}</p>
        <p className="muted note">{t("note")}</p>
      </div>
      <form onSubmit={submit} className="order-form">
        <label>{t("name")}<input name="name" autoComplete="name" minLength={2} maxLength={100} required /></label>
        <label>{t("phone")}<input name="phone" type="tel" autoComplete="tel" minLength={7} maxLength={24} required /></label>
        <label>{t("quantity")}<input name="quantity" type="number" min="1" max="100" defaultValue="1" required /></label>
        <label>{t("address")}<textarea name="address" rows={3} minLength={5} maxLength={600} autoComplete="street-address" required /></label>
        <label className="order-trap" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        <p className="muted note">{t("privacy")}</p>
        <button type="submit" className="gold-button" disabled={status === "saving"}>{t(status === "saving" ? "saving" : "submit")}</button>
        {result && <div role="status" className="form-result">
          <strong>{t("success")}</strong>
          <p>{t("reference")} <code>{result.reference}</code></p>
          {result.whatsappUrl && <a href={result.whatsappUrl} rel="noreferrer" target="_blank">{t("whatsapp")}</a>}
        </div>}
        {status !== "idle" && status !== "saving" && <p role="alert" className="form-error">{t(status)}</p>}
      </form>
    </section>
  );
}
