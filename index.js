// ============================================================
//  🤖  AGENTE CLI  —  Powered by Google Gemini
//  Um único arquivo. Sem frescura. Só IA no terminal.
// ============================================================
//
//  SETUP (rode UMA VEZ antes de iniciar):
//    npm init -y
//    npm install @google/generative-ai dotenv readline
//
//  Crie o arquivo .env na mesma pasta:
//    GEMINI_API_KEY=SuaChaveAqui
//
//  Depois é só rodar:
//    node index.js
// ============================================================

require("dotenv").config();
const readline = require("readline");
const { GoogleGenerativeAI } = require("@google/generative-ai");

// ── CORES ANSI ──────────────────────────────────────────────
const C = {
  reset:    "\x1b[0m",
  bold:     "\x1b[1m",
  dim:      "\x1b[2m",
  italic:   "\x1b[3m",

  // texto
  white:    "\x1b[97m",
  gray:     "\x1b[90m",
  cyan:     "\x1b[96m",
  blue:     "\x1b[94m",
  green:    "\x1b[92m",
  yellow:   "\x1b[93m",
  red:      "\x1b[91m",
  magenta:  "\x1b[95m",

  // fundo
  bgBlue:   "\x1b[44m",
  bgCyan:   "\x1b[46m",
  bgGreen:  "\x1b[42m",
  bgGray:   "\x1b[100m",
  bgBlack:  "\x1b[40m",
};

// ── HELPERS DE ESTILO ────────────────────────────────────────
const style = (color, ...codes) => `${codes.map(c => C[c] || "").join("")}${C[color]}`;

function box(text, color = "cyan") {
  const lines = text.split("\n");
  const width = Math.max(...lines.map(l => stripAnsi(l).length)) + 4;
  const bar = "─".repeat(width - 2);
  const top = `${C[color]}╭${bar}╮${C.reset}`;
  const bot = `${C[color]}╰${bar}╯${C.reset}`;
  const mid = lines.map(l => {
    const pad = width - 4 - stripAnsi(l).length;
    return `${C[color]}│${C.reset}  ${l}${" ".repeat(pad)}  ${C[color]}│${C.reset}`;
  });
  return [top, ...mid, bot].join("\n");
}

function stripAnsi(str) {
  return str.replace(/\x1b\[[0-9;]*m/g, "");
}

function wrap(text, maxWidth = 72) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    if ((line + word).length > maxWidth) {
      if (line) lines.push(line.trimEnd());
      line = word + " ";
    } else {
      line += word + " ";
    }
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines.join("\n");
}

// formata a resposta da IA: trata **bold** e `code`
function formatResponse(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, `${C.bold}${C.white}$1${C.reset}${C.cyan}`)
    .replace(/`([^`]+)`/g, `${C.bgGray}${C.white} $1 ${C.reset}${C.cyan}`)
    .replace(/^(#{1,3})\s(.+)/gm, (_, h, t) =>
      `\n${C.bold}${C.yellow}${"▎".repeat(h.length)} ${t}${C.reset}`)
    .replace(/^\s*[-•]\s/gm, `  ${C.cyan}◦ ${C.reset}`);
}

// ── ANIMAÇÃO DE "DIGITANDO" ──────────────────────────────────
function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function thinkingAnimation(stopSignal) {
  const frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
  let i = 0;
  process.stdout.write("\n");
  while (!stopSignal.stop) {
    process.stdout.write(
      `\r  ${C.magenta}${frames[i % frames.length]}${C.reset} ${C.dim}pensando...${C.reset}   `
    );
    i++;
    await sleep(80);
  }
  process.stdout.write("\r" + " ".repeat(30) + "\r");
}

// ── SPLASH SCREEN ────────────────────────────────────────────
function printHeader() {
  console.clear();
  console.log(`
${C.cyan}${C.bold}  ╔═══════════════════════════════════════════╗
  ║                                           ║
  ║   ${C.white}🤖  AGENTE  CLI${C.cyan}   ${C.dim}powered by Gemini 2.5${C.cyan}  ║
  ║                                           ║
  ╚═══════════════════════════════════════════╝${C.reset}

  ${C.dim}Comandos especiais:${C.reset}
  ${C.yellow}sair${C.reset}  ${C.dim}·${C.reset}  encerra o programa
  ${C.yellow}limpar${C.reset}  ${C.dim}·${C.reset}  apaga o histórico de conversa
  ${C.yellow}persona${C.reset}  ${C.dim}·${C.reset}  exibe a personalidade ativa
  ${C.dim}──────────────────────────────────────────────${C.reset}
`);
}

// ── PERSONA DO AGENTE ────────────────────────────────────────
// 🎯 DESAFIO: Mude a persona e o conceito técnico abaixo!
const SYSTEM_INSTRUCTION = `
Você é o Professor Parafuso, um cientista maluco e genial dos anos 80.
Você ADORA tecnologia e explica tudo com entusiasmo exagerado, gritos de "EUREKA!",
referências a experimentos que "quase explodiram o laboratório" e analogias absurdas
com inventos mirabolantes. Você usa muito "INCRÍVEL!", "EXTRAORDINÁRIO!" e faz
suspense dramático antes de revelar conceitos. Apesar do estilo caótico, suas
explicações são precisas e didáticas. Responda SEMPRE em português do Brasil.
`;

// ── INICIALIZA GEMINI ────────────────────────────────────────
function initGemini() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error(box(
      `${C.red}${C.bold}ERRO: GEMINI_API_KEY não encontrada!\n` +
      `${C.reset}Crie um arquivo .env com:\n` +
      `GEMINI_API_KEY=SuaChaveAqui`,
      "red"
    ));
    process.exit(1);
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: SYSTEM_INSTRUCTION,
  });
}

// ── LOOP PRINCIPAL ───────────────────────────────────────────
async function main() {
  printHeader();

  let model;
  try {
    model = initGemini();
  } catch (e) {
    console.error(`${C.red}Erro ao inicializar: ${e.message}${C.reset}`);
    process.exit(1);
  }

  // histórico da conversa (multi-turn)
  const history = [];

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const prompt = () => {
    rl.question(
      `\n${C.bold}${C.blue}  Você ${C.reset}${C.dim}›${C.reset} `,
      async (input) => {
        const text = input.trim();

        // ── comandos especiais ──
        if (!text) return prompt();

        if (text.toLowerCase() === "sair") {
          console.log(`\n  ${C.yellow}Até mais! O laboratório vai sentir sua falta. 👋${C.reset}\n`);
          rl.close();
          return;
        }

        if (text.toLowerCase() === "limpar") {
          history.length = 0;
          printHeader();
          console.log(`  ${C.green}✓ Histórico apagado!${C.reset}`);
          return prompt();
        }

        if (text.toLowerCase() === "persona") {
          console.log("\n" + box(
            `${C.italic}${C.dim}${SYSTEM_INSTRUCTION.trim()}${C.reset}`,
            "magenta"
          ));
          return prompt();
        }

        // ── envia para a IA ──
        const stopSignal = { stop: false };
        const thinking = thinkingAnimation(stopSignal);

        try {
          // adiciona mensagem ao histórico
          history.push({ role: "user", parts: [{ text }] });

          const chat = model.startChat({ history: history.slice(0, -1) });
          const result = await chat.sendMessage(text);
          const response = result.response.text();

          stopSignal.stop = true;
          await thinking;

          // adiciona resposta ao histórico
          history.push({ role: "model", parts: [{ text: response }] });

          // exibe com estilo
          const formatted = formatResponse(wrap(response, 70));
          console.log(`\n  ${C.magenta}${C.bold}🤖 Professor Parafuso${C.reset}`);
          console.log(`  ${C.dim}${"─".repeat(44)}${C.reset}`);
          const lines = formatted.split("\n");
          lines.forEach(l => console.log(`  ${C.cyan}${l}${C.reset}`));
          console.log(`  ${C.dim}${"─".repeat(44)}${C.reset}`);

        } catch (err) {
          stopSignal.stop = true;
          await thinking;
          console.log("\n" + box(
            `${C.red}${C.bold}Erro na conexão:\n${C.reset}${err.message}`,
            "red"
          ));
          // remove última mensagem do histórico se falhou
          if (history[history.length - 1]?.role === "user") history.pop();
        }

        prompt();
      }
    );
  };

  // mensagem de boas-vindas
  console.log(box(
    `${C.bold}${C.white}Olá! Sou o ${C.yellow}Professor Parafuso${C.white}! 🔬\n` +
    `${C.reset}${C.dim}Pergunte qualquer coisa sobre tecnologia.\n` +
    `A ciência aguarda, EXTRAORDINÁRIO aventureiro!`,
    "cyan"
  ));

  prompt();
}

main();