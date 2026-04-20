<template>
  <div
    :class="['transformer-container', isDark ? 'dark-theme' : 'light-theme']"
  >
    <transition name="fade">
      <div v-if="isLoading" class="loading-overlay">
        <div class="spinner"></div>
        <div class="loading-text">Processing Data...</div>
      </div>
    </transition>

    <header class="toolbar">
      <div class="brand">SECURE JSONATA STUDIO</div>

      <div v-if="error" :class="['nav-error-center', errorSourceClass]">
        <span class="error-icon">{{
          errorSource === "input" ? "!" : "?"
        }}</span>
        <div class="error-scroll-container">
          <div class="error-scroll-text">
            <strong>{{ errorSource.toUpperCase() }}:</strong> {{ error }}
          </div>
        </div>
        <button @click="error = null" class="clear-err-btn">X</button>
      </div>

      <div class="actions">
        <button
          @click="toggleDetach"
          class="btn btn-outline"
          :class="{ 'active-btn': isDetached }"
        >
          {{ isDetached ? "Attach" : "Detach" }}
        </button>
        <button @click.stop="showHistoryModal = true" class="btn btn-outline">
          History
        </button>

        <div class="dropdown-wrapper">
          <button
            @click.stop="showOptions = !showOptions"
            class="btn btn-outline"
          >
            Options
          </button>
          <transition name="fade">
            <div
              v-if="showOptions"
              class="options-dropdown"
              v-click-outside="closeOptions"
            >
              <button @click="toggleThemeAndClose" class="dropdown-item">
                {{ isDark ? "Light" : "Dark" }}
              </button>
              <label class="dropdown-item m-0 cursor-pointer"
                >Upload <input type="file" @change="handleFileUpload" hidden
              /></label>
              <button @click="beautifyAndClose" class="dropdown-item">
                Beautify
              </button>
              <button @click="xmlToAndClose" class="dropdown-item">
                XML to JSON
              </button>
              <button @click="openAboutAndClose" class="dropdown-item">
                About Me
              </button>
              <div class="dropdown-divider"></div>
              <button @click="clearAndClose" class="dropdown-item text-danger">
                Clear All
              </button>
            </div>
          </transition>
        </div>
      </div>
    </header>

    <splitpanes class="workspace" @resize="triggerMonacoResize">
      <pane min-size="10">
        <div class="pane-content">
          <label class="section-label">Input (JSON/XML)</label>
          <div ref="inputEditorContainer" class="editor-box"></div>
        </div>
      </pane>
      <pane v-if="!isDetached" min-size="15">
        <div class="pane-content">
          <label class="section-label">JSONATA Expression</label>
          <div ref="editorContainer" class="editor-box"></div>
        </div>
      </pane>
      <pane min-size="10">
        <div class="pane-content">
          <div class="result-header">
            <label class="section-label">Result</label>
            <div class="copy-container">
              <transition name="fade"
                ><span v-if="showCopyToast" class="copy-toast"
                  >Copied!</span
                ></transition
              >
              <button v-if="result" @click="copyResult" class="btn-copy-top">
                Copy
              </button>
            </div>
          </div>
          <div ref="resultContainer" class="editor-box"></div>
        </div>
      </pane>
    </splitpanes>

    <div
      v-if="isDetached"
      class="floating-editor"
      :style="floatingStyle"
      @mousedown="startDrag"
    >
      <div class="floating-header">
        <div class="drag-handle">JSONata Editor</div>
        <button @click="toggleDetach" class="floating-close-btn">X</button>
      </div>
      <div class="floating-body">
        <div ref="detachedEditorContainer" class="editor-box-floating"></div>
      </div>
    </div>

    <transition name="fade">
      <div
        v-if="showHistoryModal"
        class="modal-overlay"
        @click.self="showHistoryModal = false"
      >
        <div class="history-modal">
          <div class="modal-header">
            <h5 class="m-0">Recent Queries</h5>
            <div class="d-flex gap-2">
              <button @click="clearHistory" class="mini-btn">Clear All</button>
              <button @click="showHistoryModal = false" class="modal-close-btn">
                X
              </button>
            </div>
          </div>
          <div class="modal-body">
            <div v-if="!history.length" class="empty-state">No records</div>
            <div
              v-for="(item, idx) in history"
              :key="idx"
              @click="useHistory(item)"
              class="history-card"
            >
              <code class="history-code">{{ item }}</code>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <transition name="fade">
      <div
        v-if="showAboutModal"
        class="modal-overlay"
        @click.self="showAboutModal = false"
      >
        <div class="history-modal">
          <div class="modal-header">
            <h5 class="m-0">About Me</h5>
            <button @click="showAboutModal = false" class="modal-close-btn">
              X
            </button>
          </div>
          <div class="modal-body">
            <div class="history-card">
              <strong>{{ aboutProfile.name }}</strong>
              <div class="mt-1">{{ aboutProfile.role }}</div>
              <div class="mt-2">{{ aboutProfile.bio }}</div>
            </div>
            <div class="history-card">
              <strong>Connect With Me</strong>
              <div class="mt-1">
                <a
                  :href="aboutProfile.linkedin"
                  class="social-link-btn"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open LinkedIn profile"
                  title="LinkedIn"
                >
                  in
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <transition name="fade">
      <div
        v-if="showIntroModal"
        class="modal-overlay"
        @click.self="dismissIntroModal"
      >
        <div class="intro-modal-box">
          <div class="intro-header">
            <h5>Welcome to Secure Jsonata Studio</h5>
          </div>
          <div class="intro-content">
            <p>Jsonata is a query language for transforming JSON data.</p>
            <p>Learn the basics before getting started:</p>
            <div class="intro-button-group">
              <a
                href="https://docs.jsonata.org/overview.html"
                target="_blank"
                rel="noopener noreferrer"
                class="intro-link-btn"
              >
                Learn Jsonata
              </a>
              <button @click="dismissIntroModal" class="intro-skip-btn">
                Skip
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import {
  ref,
  onMounted,
  watch,
  nextTick,
  onBeforeUnmount,
  computed,
} from "vue";
import { Splitpanes, Pane } from "splitpanes";
import "splitpanes/dist/splitpanes.css";
import loader from "@monaco-editor/loader";
import * as monaco from "monaco-editor/esm/vs/editor/editor.api";
import "monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution";
import "monaco-editor/esm/vs/language/json/monaco.contribution";
import editorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import jsonWorker from "monaco-editor/esm/vs/language/json/json.worker?worker";
import tsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?worker";
import jsonata from "jsonata";
import { XMLParser, XMLValidator } from "fast-xml-parser";

const isDark = ref(false);
const isDetached = ref(false);
const isLoading = ref(false);
const showHistoryModal = ref(false);
const showAboutModal = ref(false);
const showIntroModal = ref(false);
const showOptions = ref(false);
const showCopyToast = ref(false);
const inputData = ref("");
const expression = ref("$");
const result = ref("");
const error = ref(null);
const errorSource = ref("");
const parseStoredHistory = () => {
  try {
    const raw = localStorage.getItem("jsonata_history_v3");
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed)
      ? parsed.filter((item) => typeof item === "string")
      : [];
  } catch {
    return [];
  }
};
const history = ref(parseStoredHistory());
const errorSourceClass = computed(() =>
  errorSource.value === "input" ? "err-input" : "err-query",
);
const aboutProfile = {
  name: "Biswajit Pradhan",
  role: "Developer of Secure Jsonata Studio",
  bio: "Thanks for using this app. If you want to add some more features you can connect with me.",
  linkedin: "https://www.linkedin.com/in/biswajit-pradhan-1a4a7b1b1/",
};

const inputEditorContainer = ref(null);
const editorContainer = ref(null);
const resultContainer = ref(null);
const detachedEditorContainer = ref(null);
let inputEditor, queryEditor, resultEditor, monacoInstance;

const vClickOutside = {
  mounted(el, binding) {
    el.clickOutsideEvent = (e) => {
      if (!(el === e.target || el.contains(e.target))) binding.value();
    };
    document.addEventListener("click", el.clickOutsideEvent);
  },
  unmounted(el) {
    document.removeEventListener("click", el.clickOutsideEvent);
  },
};

const closeOptions = () => {
  showOptions.value = false;
};
const openAboutAndClose = () => {
  showAboutModal.value = true;
  showOptions.value = false;
};
const dismissIntroModal = () => {
  showIntroModal.value = false;
};
const floatingPos = ref({ x: 150, y: 150 });
const floatingStyle = ref({ top: "150px", left: "150px" });
let dragMoveHandler = null;
let dragUpHandler = null;
let debounceTimer = null;
let latestRunId = 0;
const introSeenKey = "jsonata_intro_seen_v1";

const startDrag = (e) => {
  if (e.target.closest(".floating-header")) {
    const startX = e.clientX - floatingPos.value.x;
    const startY = e.clientY - floatingPos.value.y;
    dragMoveHandler = (m) => {
      floatingPos.value.x = m.clientX - startX;
      floatingPos.value.y = m.clientY - startY;
      floatingStyle.value = {
        top: `${floatingPos.value.y}px`,
        left: `${floatingPos.value.x}px`,
      };
    };
    dragUpHandler = () => {
      document.removeEventListener("mousemove", dragMoveHandler);
      document.removeEventListener("mouseup", dragUpHandler);
      dragMoveHandler = null;
      dragUpHandler = null;
    };
    document.addEventListener("mousemove", dragMoveHandler);
    document.addEventListener("mouseup", dragUpHandler);
  }
};

const runQuery = async () => {
  const runId = ++latestRunId;
  const trimmed = inputData.value.trim();
  if (!trimmed || !expression.value) {
    error.value = null;
    result.value = "";
    resultEditor?.setValue("");
    return;
  }
  try {
    const sourceJson = JSON.parse(trimmed);
    const query = jsonata(expression.value);
    const output = await query.evaluate(sourceJson);
    if (runId !== latestRunId) return;
    error.value = null;
    result.value = JSON.stringify(output, null, 2);
    resultEditor?.setValue(result.value);

    if (expression.value !== "$" && !history.value.includes(expression.value)) {
      history.value.unshift(expression.value);
      if (history.value.length > 20) history.value.pop();
      localStorage.setItem("jsonata_history_v3", JSON.stringify(history.value));
    }
  } catch (e) {
    if (runId !== latestRunId) return;
    if (trimmed.startsWith("<")) {
      errorSource.value = "input";
      error.value = "XML detected: Convert it via More Options.";
    } else if (e.message.includes("JSON")) {
      errorSource.value = "input";
      error.value = e.message;
    } else {
      errorSource.value = "jsonata";
      error.value = e.message;
    }
    result.value = "";
    resultEditor?.setValue("");
  }
};

const scheduleQuery = () => {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    runQuery();
  }, 200);
};

const initQueryEditor = async (container) => {
  if (!container || !monacoInstance) return;
  if (queryEditor) queryEditor.dispose();
  queryEditor = monacoInstance.editor.create(container, {
    theme: isDark.value ? "vs-dark" : "vs-light",
    value: expression.value,
    language: "javascript",
    automaticLayout: true,
    minimap: { enabled: false },
    fontSize: 13,
    lineNumbers: "off",
    suggest: {
      enabled: true,
    },
    quickSuggestions: {
      other: true,
      comments: false,
      strings: false,
    },
  });
  queryEditor.onDidChangeModelContent(() => {
    expression.value = queryEditor.getValue();
  });
};

onMounted(async () => {
  // Always show intro modal on every page load
  showIntroModal.value = true;

  window.MonacoEnvironment = {
    getWorker(_, label) {
      if (label === "json") return new jsonWorker();
      if (label === "javascript" || label === "typescript") {
        return new tsWorker();
      }
      return new editorWorker();
    },
  };

  loader.config({ monaco });
  monacoInstance = await loader.init();

  // Register field name autocomplete provider (only once)
  monacoInstance.languages.registerCompletionItemProvider("javascript", {
    provideCompletionItems: (model, position) => {
      try {
        const textUntilPosition = model.getValueInRange({
          startLineNumber: position.lineNumber,
          startColumn: 1,
          endLineNumber: position.lineNumber,
          endColumn: position.column,
        });

        const match = textUntilPosition.match(/([a-zA-Z_$][a-zA-Z0-9_$]*)$/);
        if (!match) return { suggestions: [] };

        const word = match[1];
        const wordLength = word.length;

        let jsonKeys = [];
        try {
          const trimmedInput = inputData.value.trim();
          if (trimmedInput) {
            const jsonData = JSON.parse(trimmedInput);
            if (typeof jsonData === "object" && jsonData !== null) {
              jsonKeys = Array.isArray(jsonData) ? [] : Object.keys(jsonData);
            }
          }
        } catch (e) {
          return { suggestions: [] };
        }

        const suggestions = jsonKeys
          .filter((key) => key.toLowerCase().startsWith(word.toLowerCase()))
          .map((key) => ({
            label: key,
            kind: monacoInstance.languages.CompletionItemKind.Field,
            insertText: key,
            range: new monacoInstance.Range(
              position.lineNumber,
              position.column - wordLength,
              position.lineNumber,
              position.column,
            ),
          }));

        return { suggestions };
      } catch (e) {
        return { suggestions: [] };
      }
    },
  });

  inputEditor = monacoInstance.editor.create(inputEditorContainer.value, {
    theme: isDark.value ? "vs-dark" : "vs-light",
    language: "json",
    automaticLayout: true,
    minimap: { enabled: false },
  });
  inputEditor.onDidChangeModelContent(() => {
    inputData.value = inputEditor.getValue();
  });
  initQueryEditor(editorContainer.value);
  resultEditor = monacoInstance.editor.create(resultContainer.value, {
    theme: isDark.value ? "vs-dark" : "vs-light",
    language: "json",
    readOnly: true,
    automaticLayout: true,
  });
});

const handleFileUpload = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    errorSource.value = "input";
    error.value = "File too large. Use a file under 5MB.";
    showOptions.value = false;
    e.target.value = "";
    return;
  }
  isLoading.value = true;
  const reader = new FileReader();
  reader.onload = (ev) => {
    inputEditor?.setValue(String(ev.target?.result || ""));
    isLoading.value = false;
    showOptions.value = false;
    e.target.value = "";
  };
  reader.onerror = () => {
    isLoading.value = false;
    errorSource.value = "input";
    error.value = "Unable to read the uploaded file.";
    e.target.value = "";
  };
  reader.onabort = () => {
    isLoading.value = false;
    errorSource.value = "input";
    error.value = "File read was canceled.";
    e.target.value = "";
  };
  reader.readAsText(file);
};

const beautifyAndClose = () => {
  try {
    inputEditor.setValue(JSON.stringify(JSON.parse(inputData.value), null, 2));
    error.value = null;
  } catch {
    error.value = "Invalid JSON";
    errorSource.value = "input";
  }
  showOptions.value = false;
};

const xmlToAndClose = () => {
  try {
    const xmlText = inputData.value.trim();
    if (!xmlText) {
      errorSource.value = "input";
      error.value = "No XML input to convert.";
      showOptions.value = false;
      return;
    }
    const validation = XMLValidator.validate(xmlText);
    if (validation !== true) {
      throw new Error("Invalid XML");
    }
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: "@",
      trimValues: true,
    });
    const parsedXml = parser.parse(xmlText);
    inputEditor.setValue(JSON.stringify(parsedXml, null, 2));
    error.value = null;
  } catch {
    error.value = "XML Error";
    errorSource.value = "input";
  }
  showOptions.value = false;
};

const toggleDetach = async () => {
  isDetached.value = !isDetached.value;
  await nextTick();
  await initQueryEditor(
    isDetached.value ? detachedEditorContainer.value : editorContainer.value,
  );
};

const toggleThemeAndClose = () => {
  isDark.value = !isDark.value;
  if (monacoInstance) {
    monacoInstance.editor.setTheme(isDark.value ? "vs-dark" : "vs-light");
  }
  showOptions.value = false;
};

const copyResult = () => {
  navigator.clipboard
    .writeText(result.value)
    .then(() => {
      showCopyToast.value = true;
      setTimeout(() => {
        showCopyToast.value = false;
      }, 2000);
    })
    .catch(() => {
      errorSource.value = "input";
      error.value = "Clipboard permission denied.";
    });
};

const clearAndClose = () => {
  if (confirm("Clear all?")) {
    inputEditor.setValue("");
    queryEditor.setValue("$");
    resultEditor.setValue("");
    inputData.value = "";
    expression.value = "$";
    result.value = "";
    error.value = null;
  }
  showOptions.value = false;
};

const useHistory = (item) => {
  queryEditor.setValue(item);
  showHistoryModal.value = false;
};

const clearHistory = () => {
  history.value = [];
  localStorage.removeItem("jsonata_history_v3");
};

const triggerMonacoResize = () =>
  [inputEditor, queryEditor, resultEditor].forEach((ed) => ed?.layout());

watch([inputData, expression], scheduleQuery);
onBeforeUnmount(() => {
  if (debounceTimer) clearTimeout(debounceTimer);
  if (dragMoveHandler) {
    document.removeEventListener("mousemove", dragMoveHandler);
  }
  if (dragUpHandler) {
    document.removeEventListener("mouseup", dragUpHandler);
  }
  [inputEditor, queryEditor, resultEditor].forEach((ed) => ed?.dispose());
});
</script>

<style scoped>
.light-theme {
  --bg-main: #f8f9fa;
  --bg-pane: #ffffff;
  --text-main: #212529;
  --border: #dee2e6;
  --accent: #0d6efd;
  --err-input: #dc3545;
  --err-query: #fd7e14;
  --card-bg: #f1f3f5;
}

.dark-theme {
  --bg-main: #121212;
  --bg-pane: #1e1e1e;
  --text-main: #e0e0e0;
  --border: #333;
  --accent: #0d6efd;
  --err-input: #902727;
  --err-query: #b35900;
  --card-bg: #252525;
}

.transformer-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--bg-main);
  color: var(--text-main);
  font-family: system-ui, sans-serif;
  overflow: hidden;
  position: relative;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  padding: 0 1rem;
  background: var(--bg-pane);
  border-bottom: 1px solid var(--border);
  align-items: center;
  height: 55px;
  z-index: 1000;
  flex-shrink: 0;
}

.actions {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.brand {
  font-weight: 800;
  color: var(--accent);
  font-size: 1rem;
}

.nav-error-center {
  flex: 1;
  margin: 0 1.5rem;
  background: var(--err-input);
  color: white;
  border-radius: 6px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  overflow: hidden;
  max-width: 400px;
  height: 32px;
}

.err-query {
  background: var(--err-query);
}

.error-scroll-container {
  flex: 1;
  overflow: hidden;
  position: relative;
  height: 100%;
  display: flex;
  align-items: center;
}

.error-scroll-text {
  white-space: nowrap;
  font-size: 0.8rem;
  font-family: monospace;
  position: absolute;
  left: 0;
  animation: marquee 12s linear infinite;
}

@keyframes marquee {
  0% {
    transform: translateX(100%);
  }

  100% {
    transform: translateX(-100%);
  }
}

.clear-err-btn {
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  font-size: 1.2rem;
  margin-left: 8px;
}

.workspace {
  flex: 1;
  height: calc(100vh - 55px);
}

.pane-content {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 12px;
  background: var(--bg-pane);
  box-sizing: border-box;
  overflow: hidden;
}

.section-label {
  font-size: 0.7rem;
  font-weight: 700;
  color: #6c757d;
  text-transform: uppercase;
  margin-bottom: 8px;
}

.editor-box {
  flex: 1;
  border: 1px solid var(--border);
  border-radius: 6px;
  overflow: hidden;
  background: var(--bg-main);
}

.floating-editor {
  position: fixed;
  width: 600px;
  height: 450px;
  background: var(--bg-pane);
  border: 2px solid var(--accent);
  border-radius: 12px;
  z-index: 15000;
  display: flex;
  flex-direction: column;
  box-shadow: 0 15px 45px rgba(0, 0, 0, 0.4);
  overflow: hidden;
}

.floating-header {
  background: var(--accent);
  color: white;
  padding: 10px;
  cursor: move;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.floating-body {
  flex: 1;
  padding: 10px;
  display: flex;
  flex-direction: column;
}

.editor-box-floating {
  flex: 1;
  border: 1px solid var(--border);
  border-radius: 6px;
  overflow: hidden;
}

.floating-close-btn {
  background: none;
  border: none;
  color: white;
  font-size: 1.5rem;
  cursor: pointer;
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  z-index: 30000;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(2px);
}

.history-modal {
  width: 550px;
  max-height: 70vh;
  background: var(--bg-pane);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--border);
}

.modal-header {
  padding: 15px;
  border-bottom: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-body {
  padding: 10px;
  overflow-y: auto;
}

.history-card {
  background: var(--card-bg);
  padding: 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  cursor: pointer;
  margin-bottom: 8px;
}

.history-code {
  font-family: monospace;
  font-size: 0.85rem;
  word-break: break-all;
}

.intro-modal-box {
  width: 420px;
  background: var(--bg-pane);
  border-radius: 12px;
  border: 1px solid var(--border);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
  overflow: hidden;
}

.intro-header {
  padding: 24px;
  border-bottom: 1px solid var(--border);
  background: linear-gradient(135deg, var(--accent), #0a58ca);
  color: white;
}

.intro-header h5 {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 600;
}

.intro-content {
  padding: 24px;
  text-align: center;
}

.intro-content p {
  margin: 0 0 12px 0;
  font-size: 0.95rem;
  color: var(--text-main);
  line-height: 1.5;
}

.intro-content p:last-of-type {
  margin-bottom: 20px;
}

.intro-button-group {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.intro-link-btn,
.intro-skip-btn {
  padding: 10px 20px;
  border-radius: 6px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
  text-decoration: none;
  display: inline-block;
}

.intro-link-btn {
  background: var(--accent);
  color: white;
}

.intro-link-btn:hover {
  opacity: 0.9;
}

.intro-skip-btn {
  background: var(--card-bg);
  color: var(--text-main);
  border: 1px solid var(--border);
}

.intro-skip-btn:hover {
  background: var(--border);
}

.btn {
  background: linear-gradient(180deg, var(--bg-pane), var(--card-bg));
  color: var(--text-main);
  border: 1px solid var(--border);
  padding: 7px 14px;
  cursor: pointer;
  border-radius: 8px;
  font-size: 0.8rem;
  margin-left: 0;
  font-weight: 600;
  letter-spacing: 0.01em;
  transition:
    background 0.2s,
    border-color 0.2s,
    transform 0.08s,
    box-shadow 0.2s;
}

.btn:hover {
  border-color: var(--accent);
  box-shadow: 0 6px 14px rgba(13, 110, 253, 0.16);
}

.btn:active {
  transform: translateY(1px);
}

.btn:focus-visible,
.btn-copy-top:focus-visible,
.mini-btn:focus-visible,
.modal-close-btn:focus-visible,
.clear-err-btn:focus-visible,
.social-link-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.active-btn {
  background: #198754 !important;
  color: white !important;
  border-color: #198754 !important;
  box-shadow: 0 8px 18px rgba(25, 135, 84, 0.28);
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.copy-toast {
  background: #198754;
  color: white;
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 4px;
  margin-right: 8px;
}

.btn-copy-top {
  background: linear-gradient(180deg, #2fa769, #198754);
  color: white;
  border: 1px solid #198754;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    transform 0.08s,
    box-shadow 0.2s;
}

.btn-copy-top:hover {
  box-shadow: 0 8px 18px rgba(25, 135, 84, 0.28);
}

.btn-copy-top:active {
  transform: translateY(1px);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.4s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.dropdown-wrapper {
  position: relative;
  display: inline-block;
}

.options-dropdown {
  position: absolute;
  top: 110%;
  right: 0;
  background: var(--bg-pane);
  border: 1px solid var(--border);
  border-radius: 8px;
  min-width: 180px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
  z-index: 2000;
  padding: 4px 0;
}

.dropdown-item {
  width: 100%;
  text-align: left;
  background: none;
  border: none;
  padding: 10px 15px;
  color: var(--text-main);
  font-size: 0.85rem;
  cursor: pointer;
  display: block;
}

.dropdown-item:hover {
  background: var(--accent);
  color: white;
}

.dropdown-item.text-danger {
  color: #dc3545;
}

.dropdown-item.text-danger:hover {
  background: #dc3545;
  color: #fff;
}

.dropdown-divider {
  height: 1px;
  background: var(--border);
  margin: 4px 0;
}

.social-link-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: #0a66c2;
  border: 1px solid #0a66c2;
  color: #fff;
  font-weight: 700;
  font-family: "Segoe UI", Arial, sans-serif;
  font-size: 0.95rem;
  text-decoration: none;
  transition:
    transform 0.08s,
    box-shadow 0.2s,
    background 0.2s;
}

.social-link-btn:hover {
  background: #0059a8;
  box-shadow: 0 8px 16px rgba(10, 102, 194, 0.3);
}

.social-link-btn:active {
  transform: translateY(1px);
}

.mini-btn,
.modal-close-btn,
.floating-close-btn,
.clear-err-btn {
  border: 1px solid transparent;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background 0.2s,
    color 0.2s,
    border-color 0.2s,
    transform 0.08s;
}

.mini-btn {
  background: linear-gradient(180deg, var(--bg-pane), var(--card-bg));
  color: var(--text-main);
  border-color: var(--border);
  padding: 6px 10px;
  font-size: 0.75rem;
}

.mini-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.mini-btn:active,
.modal-close-btn:active,
.floating-close-btn:active,
.clear-err-btn:active {
  transform: translateY(1px);
}

.modal-close-btn,
.floating-close-btn,
.clear-err-btn {
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  line-height: 1;
}

.modal-close-btn {
  background: transparent;
  color: var(--text-main);
  border-color: var(--border);
}

.modal-close-btn:hover {
  background: var(--card-bg);
  border-color: var(--accent);
  color: var(--accent);
}

.floating-close-btn {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  border-color: rgba(255, 255, 255, 0.4);
}

.floating-close-btn:hover {
  background: rgba(255, 255, 255, 0.24);
}

.clear-err-btn {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  border-color: rgba(255, 255, 255, 0.35);
}

.clear-err-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.loading-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  z-index: 40000;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: white;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #ffffff33;
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

:deep(.splitpanes__splitter) {
  background-color: var(--border);
  width: 4px !important;
}

:deep(.splitpanes__splitter:hover) {
  background-color: var(--accent);
}

@media (max-width: 1024px) {
  .brand {
    font-size: 0.85rem;
  }

  .nav-error-center {
    max-width: 280px;
    margin: 0 0.75rem;
  }

  .btn {
    padding: 6px 10px;
    font-size: 0.75rem;
  }

  .floating-editor {
    width: min(90vw, 560px);
    height: min(70vh, 420px);
  }
}

@media (max-width: 768px) {
  .toolbar {
    height: auto;
    min-height: 55px;
    gap: 8px;
    flex-wrap: wrap;
    padding: 8px;
  }

  .brand {
    order: 1;
    flex: 1 1 auto;
  }

  .actions {
    order: 2;
    width: 100%;
    justify-content: flex-end;
    flex-wrap: wrap;
  }

  .nav-error-center {
    order: 3;
    max-width: 100%;
    margin: 0;
    flex-basis: 100%;
  }

  .workspace {
    height: calc(100vh - 95px);
  }

  .history-modal {
    width: min(92vw, 550px);
    max-height: 78vh;
  }

  .intro-modal-box {
    width: min(90vw, 420px);
  }

  .intro-button-group {
    flex-direction: column;
  }

  .intro-link-btn,
  .intro-skip-btn {
    width: 100%;
  }

  .floating-editor {
    left: 5vw !important;
    top: 12vh !important;
    width: 90vw;
    height: 68vh;
  }
}
</style>
