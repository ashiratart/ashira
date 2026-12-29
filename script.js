// ========== MENU MOBILE ==========
const toggle = document.getElementById('menuToggle');
const menu = document.getElementById('menu');

toggle.addEventListener('click', () => {
  menu.classList.toggle('open');
});

// fecha ao clicar em um link (mobile)
menu.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => menu.classList.remove('open'));
});

// ========== TYPING EFFECT ==========
const titles = [
  'Desenvolvedor PHP/Symfony',
  'Automação & Infraestrutura',
  'Python & Integração de APIs',
  'Linux & Windows Server',
];

const typedEl = document.getElementById('typed');
let tIndex = 0, cIndex = 0, deleting = false;

function type() {
  const current = titles[tIndex];
  if (!deleting) {
    typedEl.textContent = current.slice(0, ++cIndex);
    if (cIndex === current.length) {
      deleting = true;
      setTimeout(type, 1800);
      return;
    }
  } else {
    typedEl.textContent = current.slice(0, --cIndex);
    if (cIndex === 0) {
      deleting = false;
      tIndex = (tIndex + 1) % titles.length;
    }
  }
  setTimeout(type, deleting ? 40 : 80);
}
type();

// ========== ANO NO FOOTER ==========
document.getElementById('year').textContent = new Date().getFullYear();

// ========== REVEAL + SKILL BARS ON SCROLL ==========
const revealEls = document.querySelectorAll(
  '.section, .skill-card, .timeline-item, .project-card, .formation-box, .contact-card, .about-text, .about-list'
);
revealEls.forEach(el => el.classList.add('reveal'));

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      // anima as barras de skill dentro do elemento
      entry.target.querySelectorAll('.bar').forEach(bar => {
        const level = bar.dataset.level || 50;
        bar.style.setProperty('--w', level + '%');
        bar.classList.add('animate');
      });
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

revealEls.forEach(el => observer.observe(el));

// barras que já estão visíveis (hero/skills iniciais)
document.querySelectorAll('.skills-grid .bar').forEach(bar => {
  const level = bar.dataset.level || 50;
  bar.style.setProperty('--w', level + '%');
});