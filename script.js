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

// ========== TERMINAL INTERATIVO ==========
const terminalLanguage = document.getElementById('terminalLanguage');
const terminalCode = document.getElementById('terminalCode');
const terminalOutput = document.getElementById('terminalOutput');
const terminalLineNumbers = document.getElementById('terminalLineNumbers');
const terminalRun = document.getElementById('terminalRun');
const terminalClear = document.getElementById('terminalClear');
const terminalApiUrl = window.ASHIRA_TERMINAL_API || '/api/execute';

const terminalExamples = {
  php: `<?php\n$nome = "Ashira";\n$ano = 2026;\necho "Olá, " . $nome . "!\\n";\necho "Ano: " . $ano;`,
  c: `#include <stdio.h>\n\nint main() {\n  int ano = 2026;\n  printf("Olá, Ashira!\\n");\n  printf("Ano: %d", ano);\n  return 0;\n}`,
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  string nome = "Ashira";\n  cout << "Olá, " << nome << "!" << endl;\n  cout << "C++ no terminal" << endl;\n  return 0;\n}`,
  fortran: `program hello\n  character(len=20) :: nome\n  nome = "Ashira"\n  print *, "Olá, ", trim(nome), "!"\n  print *, "Fortran no terminal"\nend program hello`
};

function setTerminalExample() {
  terminalCode.value = terminalExamples[terminalLanguage.value];
  terminalOutput.textContent = 'Selecione uma linguagem e execute o exemplo.';
  terminalOutput.classList.remove('error');
  updateTerminalLineNumbers();
}

function updateTerminalLineNumbers() {
  const count = terminalCode.value.split('\n').length;
  terminalLineNumbers.textContent = Array.from({ length: count }, (_, i) => i + 1).join('\n');
}

async function executeTerminalCode() {
  terminalOutput.classList.remove('error');

  try {
    const language = terminalLanguage.value;
    const code = terminalCode.value.trim();
    if (!code) throw new Error('Digite algum código antes de executar.');

    terminalOutput.textContent = 'Compilando em ambiente isolado...';
    const response = await fetch(terminalApiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language, code })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Falha ao executar.');

    terminalOutput.textContent = result.output || '(sem saída)';
  } catch (error) {
    terminalOutput.textContent = `Erro: ${error.message}`;
    terminalOutput.classList.add('error');
  }
}

terminalLanguage.addEventListener('change', setTerminalExample);
terminalCode.addEventListener('input', updateTerminalLineNumbers);
terminalCode.addEventListener('scroll', () => {
  terminalLineNumbers.scrollTop = terminalCode.scrollTop;
});
terminalCode.addEventListener('keydown', event => {
  if (event.key === 'Tab') {
    event.preventDefault();
    const start = terminalCode.selectionStart;
    const end = terminalCode.selectionEnd;
    terminalCode.setRangeText('  ', start, end, 'end');
    updateTerminalLineNumbers();
  }
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    executeTerminalCode();
  }
});
terminalRun.addEventListener('click', executeTerminalCode);
terminalClear.addEventListener('click', () => {
  terminalCode.value = '';
  terminalOutput.textContent = 'Terminal limpo.';
  terminalOutput.classList.remove('error');
  updateTerminalLineNumbers();
  terminalCode.focus();
});

setTerminalExample();