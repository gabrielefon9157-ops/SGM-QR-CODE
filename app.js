// SGM Landing Page Script
document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Update footer year
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // --- Scroll reveal for sections & device frame ---
  const revealTargets = document.querySelectorAll('.reveal, .device-frame');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });
    revealTargets.forEach((el) => revealObserver.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
  }

  // --- Product demo: cycle persona views (Analista / Creativo / Manager) ---
  const deviceFrame = document.getElementById('device-frame');
  const personaPanels = document.querySelectorAll('.persona-panel');
  const personaChip = document.getElementById('persona-chip');
  const PERSONA_LABELS = {
    analista: 'Vista: Analista',
    creativo: 'Vista: Creativo',
    manager: 'Vista: Manager'
  };

  function showPersona(index) {
    personaPanels.forEach((panel, i) => panel.classList.toggle('active', i === index));
    const key = personaPanels[index] ? personaPanels[index].getAttribute('data-persona') : null;
    if (key) {
      if (personaChip) personaChip.textContent = PERSONA_LABELS[key] || '';
      if (deviceFrame) deviceFrame.setAttribute('data-persona', key);
    }
  }

  if (personaPanels.length && !prefersReducedMotion) {
    let personaIndex = 0;
    setInterval(() => {
      personaIndex = (personaIndex + 1) % personaPanels.length;
      showPersona(personaIndex);
    }, 3400);
  }

  // --- Finale: fireworks canvas animation ---
  function createFireworks(canvas) {
    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    const COLORS = ['#FF4D80', '#FFAA00', '#528E65', '#4A89DC', '#FFFFFF'];
    let rockets = [];
    let particles = [];
    let running = false;
    let rafId = null;

    function spawnBurst(x, y) {
      const count = 42;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.25;
        const speed = 1.6 + Math.random() * 3.2;
        particles.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          life: 1,
          decay: 0.014 + Math.random() * 0.012
        });
      }
    }

    function addRocket(xRatio, targetYRatio) {
      rockets.push({
        x: w * xRatio,
        y: h,
        targetY: h * targetYRatio,
        vy: -(h * 0.018 + Math.random() * 2)
      });
    }

    function tick() {
      ctx.fillStyle = 'rgba(12, 12, 16, 0.24)';
      ctx.fillRect(0, 0, w, h);

      rockets.forEach((r) => {
        r.y += r.vy;
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#FFF3D6';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2, 0, Math.PI * 2);
        ctx.fill();
      });
      rockets = rockets.filter((r) => {
        if (r.y <= r.targetY) {
          spawnBurst(r.x, r.y);
          return false;
        }
        return true;
      });

      particles.forEach((p) => {
        p.vy += 0.045;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;
        ctx.globalAlpha = Math.max(p.life, 0);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      particles = particles.filter((p) => p.life > 0);

      if (running) rafId = requestAnimationFrame(tick);
    }

    return {
      play(onPeak) {
        if (running) return;
        running = true;
        ctx.fillStyle = '#0c0c10';
        ctx.fillRect(0, 0, w, h);
        tick();

        addRocket(0.32, 0.32);
        setTimeout(() => addRocket(0.68, 0.26), 420);
        setTimeout(() => addRocket(0.5, 0.4), 840);

        setTimeout(() => { if (onPeak) onPeak(); }, 1750);
        setTimeout(() => {
          running = false;
          if (rafId) cancelAnimationFrame(rafId);
        }, 3400);
      }
    };
  }

  const finaleSection = document.getElementById('finale');
  const fireworksCanvas = document.getElementById('fireworks-canvas');
  const finaleReveal = document.getElementById('finale-reveal');

  if (finaleSection && fireworksCanvas && finaleReveal) {
    const revealFinale = () => finaleReveal.classList.add('show');

    if (prefersReducedMotion) {
      const staticObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealFinale();
            staticObserver.disconnect();
          }
        });
      }, { threshold: 0.3 });
      staticObserver.observe(finaleSection);
    } else {
      const fireworks = createFireworks(fireworksCanvas);
      const finaleObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            fireworks.play(revealFinale);
            finaleObserver.disconnect();
          }
        });
      }, { threshold: 0.4 });
      finaleObserver.observe(finaleSection);
    }
  }

  // --- Feedback form: star rating + submission straight to Supabase ---
  const stars = document.querySelectorAll('.star');
  const ratingInput = document.getElementById('rating-value');
  const feedbackForm = document.getElementById('feedback-form');
  const feedbackError = document.getElementById('feedback-error');
  const feedbackThanks = document.getElementById('feedback-thanks');
  const feedbackSubmit = document.getElementById('feedback-submit');

  const SUPABASE_URL = 'https://ushhbutydsezhfnthxhj.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVzaGhidXR5ZHNlemhmbnRoeGhqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4ODE4MTQsImV4cCI6MjEwMDQ1NzgxNH0.aKgDnHoOuvep5TcnO1aHte3kjYwr9Ysvh02tkKgFAO8';
  const SUPABASE_TABLE = 'feedback';

  stars.forEach((star) => {
    star.addEventListener('click', () => {
      const value = parseInt(star.getAttribute('data-value'), 10);
      if (ratingInput) ratingInput.value = String(value);
      stars.forEach((s) => {
        s.classList.toggle('filled', parseInt(s.getAttribute('data-value'), 10) <= value);
      });
      if (feedbackError) feedbackError.hidden = true;
    });
  });

  if (feedbackForm) {
    const feedbackComment = document.getElementById('feedback-comment');
    const feedbackName = document.getElementById('feedback-name');
    const feedbackEmail = document.getElementById('feedback-email');

    feedbackForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rating = ratingInput ? parseInt(ratingInput.value, 10) : 0;

      if (!rating) {
        if (feedbackError) {
          feedbackError.textContent = 'Seleziona una valutazione prima di inviare.';
          feedbackError.hidden = false;
        }
        return;
      }
      if (!feedbackComment.value.trim() || !feedbackName.value.trim() || !feedbackEmail.value.trim()) {
        if (feedbackError) {
          feedbackError.textContent = 'Compila commento, nome ed email prima di inviare.';
          feedbackError.hidden = false;
        }
        return;
      }
      if (!feedbackEmail.value.includes('@')) {
        if (feedbackError) {
          feedbackError.textContent = 'Inserisci un indirizzo email valido.';
          feedbackError.hidden = false;
        }
        return;
      }
      if (feedbackError) feedbackError.hidden = true;

      feedbackSubmit.classList.add('jump');
      feedbackSubmit.addEventListener('animationend', () => {
        feedbackSubmit.classList.remove('jump');
      }, { once: true });

      feedbackSubmit.disabled = true;
      feedbackSubmit.textContent = 'Invio...';

      if (SUPABASE_URL.includes('YOUR_SUPABASE_URL')) {
        console.warn('[SGM] Supabase non configurato: sostituisci SUPABASE_URL e SUPABASE_ANON_KEY in app.js (vedi istruzioni).');
        feedbackForm.hidden = true;
        if (feedbackThanks) feedbackThanks.hidden = false;
        return;
      }

      try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            Prefer: 'return=minimal'
          },
          body: JSON.stringify({
            rating: parseInt(ratingInput.value, 10),
            comment: feedbackComment.value.trim(),
            name: feedbackName.value.trim(),
            email: feedbackEmail.value.trim()
          })
        });
        if (!res.ok) throw new Error('Supabase response not ok: ' + res.status);
        feedbackForm.hidden = true;
        if (feedbackThanks) feedbackThanks.hidden = false;
      } catch (err) {
        feedbackSubmit.disabled = false;
        feedbackSubmit.textContent = 'Invia';
        if (feedbackError) {
          feedbackError.textContent = 'Invio non riuscito. Riprova tra poco.';
          feedbackError.hidden = false;
        }
      }
    });
  }
});
