let sessionId = null;
let isLoading = false;

function setStatus(text, isError = false) {
  const statusLabel = document.getElementById('connectionStatus');
  const statusDot = document.querySelector('.status-dot');
  if (statusLabel) statusLabel.textContent = text;
  if (statusDot) {
    statusDot.style.background = isError ? '#ff5f6d' : 'var(--teal)';
  }
}

async function initSession() {
  try {
    const response = await fetch('/api/new-session', { method: 'POST' });
    const data = await response.json();
    if (data.sessionId) {
      sessionId = data.sessionId;
      setStatus('En línea');
    } else {
      setStatus('Sesión no disponible', true);
    }
  } catch (error) {
    console.error('Error inicializando sesión:', error);
    setStatus('Desconectado', true);
  }
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function quickSend(text) {
  const input = document.getElementById('userInput');
  if (!input || isLoading) return;
  input.value = text;
  autoResize(input);
  sendMessage();
}

function bindQuickButtons() {
  document.querySelectorAll('[data-quick]').forEach((button) => {
    button.removeEventListener('click', quickClickHandler);
    button.addEventListener('click', quickClickHandler);
  });
}

function quickClickHandler(event) {
  const text = event.currentTarget.getAttribute('data-quick');
  if (text) {
    quickSend(text);
  }
}

async function newChat() {
  sessionId = null;
  const msgs = document.getElementById('messages');
  msgs.innerHTML = `
    <div class="welcome" id="welcomeScreen">
      <div class="welcome-icon">🏥</div>
      <h2>Nueva consulta</h2>
      <p>¿En qué puedo ayudarte hoy? Cuéntame tus síntomas o haz una pregunta médica.</p>
      <div class="quick-prompts">
        <button class="quick-btn" data-quick="Tengo dolor de cabeza y fiebre desde ayer, ¿qué puede ser?">
          <span>🤒</span>Tengo fiebre y dolor de cabeza
        </button>
        <button class="quick-btn" data-quick="Calcúlame el IMC para 75kg y 170cm de altura">
          <span>⚖️</span>Calcular mi IMC
        </button>
        <button class="quick-btn" data-quick="¿Cuánta agua debo beber si peso 68kg y hago ejercicio moderado?">
          <span>💧</span>¿Cuánta agua al día?
        </button>
        <button class="quick-btn" data-quick="¿Para qué sirve el ibuprofeno?">
          <span>💊</span>Info sobre medicamento
        </button>
      </div>
    </div>`;
  bindQuickButtons();
  await initSession();
  document.getElementById('userInput')?.focus();
}

async function sendMessage() {
  const input = document.getElementById('userInput');
  const text = input?.value.trim();
  if (!text || isLoading) return;

  if (!sessionId) {
    await initSession();
  }

  const ws = document.getElementById('welcomeScreen');
  if (ws) ws.remove();

  isLoading = true;
  input.value = '';
  input.style.height = 'auto';
  document.getElementById('sendBtn').disabled = true;

  appendMessage('user', text);

  const typingId = appendTyping();

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, sessionId }),
    });

    const data = await res.json();
    removeTyping(typingId);

    if (data.error) {
      setStatus('Error de servidor', true);
      appendMessage('bot', `⚠️ Error: ${data.error}`);
    } else {
      sessionId = data.sessionId || sessionId;
      setStatus('En línea');
      appendMessage('bot', data.response, data.toolsUsed);
      highlightTools(data.toolsUsed);
    }
  } catch (err) {
    removeTyping(typingId);
    setStatus('Desconectado', true);
    appendMessage('bot', '❌ No se pudo conectar con el servidor. Asegúrate de que esté corriendo.');
  }

  isLoading = false;
  document.getElementById('sendBtn').disabled = false;
  input?.focus();
}

function appendMessage(role, text, toolsUsed = []) {
  const msgs = document.getElementById('messages');
  const div = document.createElement('div');
  div.className = `message ${role}`;

  const avatar = document.createElement('div');
  avatar.className = `avatar ${role}`;
  avatar.textContent = role === 'bot' ? '🏥' : '👤';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.innerHTML = formatText(text);

  if (toolsUsed && toolsUsed.length > 0) {
    const toolsDiv = document.createElement('div');
    toolsDiv.className = 'tools-used';

    const label = document.createElement('div');
    label.className = 'tools-label';
    label.textContent = 'Herramientas utilizadas';
    toolsDiv.appendChild(label);

    const toolNames = {
      evaluar_sintomas: 'Evaluación de síntomas',
      calcular_imc: 'Cálculo de IMC',
      consultar_medicamento: 'Consulta de medicamento',
      urgencia_medica: 'Evaluación de urgencia',
      calcular_dosis_agua: 'Cálculo de hidratación',
    };

    toolsUsed.forEach((t) => {
      const item = document.createElement('div');
      item.className = 'tool-used-item';
      item.textContent = toolNames[t.nombre] || t.nombre;
      toolsDiv.appendChild(item);
    });

    bubble.appendChild(toolsDiv);
  }

  div.appendChild(avatar);
  div.appendChild(bubble);
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function formatText(text) {
  if (!text) return '';
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code style="background:#1e2d45;padding:2px 6px;border-radius:4px;font-size:12px">$1</code>')
    .replace(/\n/g, '<br>');
}

function appendTyping() {
  const msgs = document.getElementById('messages');
  const id = 'typing-' + Date.now();
  const div = document.createElement('div');
  div.className = 'message bot';
  div.id = id;
  div.innerHTML = `
    <div class="avatar bot">🏥</div>
    <div class="bubble" style="background:var(--bg-card);border:1px solid var(--border)">
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    </div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  return id;
}

function removeTyping(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

const toolMap = {
  evaluar_sintomas: 'tb-sintomas',
  calcular_imc: 'tb-imc',
  consultar_medicamento: 'tb-medicamento',
  urgencia_medica: 'tb-urgencia',
  calcular_dosis_agua: 'tb-agua',
};

function highlightTools(toolsUsed) {
  Object.values(toolMap).forEach((id) => {
    document.getElementById(id)?.classList.remove('active');
  });

  if (!toolsUsed) return;

  toolsUsed.forEach((t) => {
    const badgeId = toolMap[t.nombre];
    if (badgeId) {
      const el = document.getElementById(badgeId);
      if (el) {
        el.classList.add('active');
        setTimeout(() => el.classList.remove('active'), 4000);
      }
    }
  });
}

function bindUiEvents() {
  document.getElementById('btnNewChat')?.addEventListener('click', newChat);
  document.getElementById('sendBtn')?.addEventListener('click', sendMessage);
  const input = document.getElementById('userInput');
  if (input) {
    input.addEventListener('keydown', handleKey);
    input.addEventListener('input', () => autoResize(input));
  }
  bindQuickButtons();
}

document.addEventListener('DOMContentLoaded', () => {
  bindUiEvents();
  newChat();
});
