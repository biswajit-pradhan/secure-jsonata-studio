<template>
  <div
    :class="['transformer-container', isDark ? 'dark-theme' : 'light-theme']"
  >
    <transition name="fade">
      <div v-if="isLoading" class="loading-overlay">
        <div class="spinner"></div>
        <div class="loading-text">{{ loadingMessage }}</div>
      </div>
    </transition>

    <header class="toolbar">
      <div class="brand">SECURE JSONATA STUDIO</div>

      <div v-if="error" class="nav-error-center err-query">
        <span class="error-icon">⚡</span>
        <div class="error-scroll-container">
          <div class="error-scroll-text">
            <strong>ERROR:</strong> {{ error }}
          </div>
        </div>
        <button @click="error = null" class="clear-err-btn">×</button>
      </div>

      <div class="actions">
        <button
          @click="toggleDetach"
          class="btn btn-outline"
          :class="{ 'active-btn': isDetached }"
        >
          {{ isDetached ? "📥 Attach" : "↗️ Detach" }}
        </button>
        <button @click.stop="showHistoryModal = true" class="btn btn-outline">
          📜 History
        </button>

        <div class="dropdown-wrapper">
          <button
            @click.stop="showOptions = !showOptions"
            class="btn btn-outline"
          >
            ⚙️ Options
          </button>
          <transition name="fade">
            <div
              v-if="showOptions"
              class="options-dropdown"
              v-click-outside="closeOptions"
            >
              <button @click="toggleThemeAndClose" class="dropdown-item">
                {{ isDark ? "☀️ Light" : "🌙 Dark" }}
              </button>
              <label class="dropdown-item m-0 cursor-pointer"
                >📤 Upload <input type="file" @change="handleFileUpload" hidden
              /></label>
              <button @click="beautifyAndClose" class="dropdown-item">
                ✨ Beautify
              </button>
              <button @click="xmlToAndClose" class="dropdown-item">
                🔄 XML ➔ JSON
              </button>
              <div class="dropdown-divider"></div>
              <button
                @click="saveWorkspace"
                class="dropdown-item"
                title="Save the current input, expression, and theme in this browser on this device."
              >
                💾 Save Workspace
              </button>
              <button
                @click="loadWorkspace"
                class="dropdown-item"
                :disabled="!hasSavedWorkspace"
                title="Restore the saved input, expression, and theme. This replaces the current workspace."
              >
                📂 Load Saved Workspace
              </button>
              <button
                @click="deleteWorkspace"
                class="dropdown-item"
                :disabled="!hasSavedWorkspace"
                title="Permanently remove the saved workspace from this browser. Current editor contents stay unchanged."
              >
                🗑️ Delete Saved Workspace
              </button>
              <div class="workspace-note">
                Saved only in this browser on this device.
              </div>
              <div v-if="workspaceStatus" class="workspace-status">
                {{ workspaceStatus }}
              </div>
              <div class="dropdown-divider"></div>
              <button @click="clearAndClose" class="dropdown-item text-danger">
                🗑️ Clear All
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
          <div class="query-header">
            <label class="section-label">JSONATA Expression</label>
            <button class="examples-button" @click="showExamplesModal = true">
              ✨ Examples
            </button>
          </div>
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
                📋 Copy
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
        <div class="drag-handle">⠿ JSONata Editor</div>
        <button @click="toggleDetach" class="floating-close-btn">×</button>
      </div>
      <div class="floating-body">
        <div ref="detachedEditorContainer" class="editor-box-floating"></div>
      </div>
    </div>

    <transition name="fade">
      <div
        v-if="showExamplesModal"
        class="modal-overlay"
        @click.self="showExamplesModal = false"
      >
        <div
          class="examples-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="examples-title"
        >
          <div class="modal-header">
            <div>
              <h5 id="examples-title" class="m-0">JSONata Examples</h5>
              <p class="modal-description">
                Choose an example to put its expression in the editor.
              </p>
            </div>
            <button
              @click="showExamplesModal = false"
              class="modal-close-btn"
              aria-label="Close examples"
            >
              ×
            </button>
          </div>
          <div class="examples-search">
            <input
              v-model="exampleSearch"
              type="search"
              placeholder="Search examples..."
              aria-label="Search JSONata examples"
            />
          </div>
          <div class="modal-body examples-list">
            <div v-if="!filteredExamples.length" class="empty-state">
              No matching examples
            </div>
            <button
              v-for="example in filteredExamples"
              :key="example.title"
              class="example-card"
              @click="useExample(example)"
            >
              <span class="example-card-heading">
                <strong>{{ example.title }}</strong>
                <span class="example-category">{{ example.category }}</span>
              </span>
              <span class="example-description">{{ example.description }}</span>
              <code class="example-expression">{{ example.expression }}</code>
            </button>
          </div>
        </div>
      </div>
    </transition>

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
                ×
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
import * as monaco from "monaco-editor/esm/vs/editor/editor.api";
import "monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution";
import "monaco-editor/esm/vs/language/json/monaco.contribution";
import jsonata from "jsonata";
import convert from "xml-js";

const isDark = ref(false);
const isDetached = ref(false);
const isLoading = ref(false);
const loadingMessage = ref("Processing...");
const showHistoryModal = ref(false);
const showExamplesModal = ref(false);
const showOptions = ref(false);
const showCopyToast = ref(false);
const exampleSearch = ref("");
const workspaceStatus = ref("");
const hasSavedWorkspace = ref(false);
const inputData = ref("");
const expression = ref("$");
const result = ref("");
const error = ref(null);
const history = ref(
  JSON.parse(localStorage.getItem("jsonata_history_v3") || "[]"),
);

const WORKSPACE_STORAGE_KEY = "jsonata_workspace_v1";
const examples = [
  {
    title: "Access a nested field",
    category: "Fields",
    description: "Read a value from a nested object.",
    expression: "customer.name",
  },
  {
    title: "Filter an array",
    category: "Arrays",
    description: "Keep items whose price is greater than 20.",
    expression: "items[price > 20]",
  },
  {
    title: "Select a field from each item",
    category: "Arrays",
    description: "Return the name from every item.",
    expression: "items.name",
  },
  {
    title: "Calculate a total",
    category: "Functions",
    description: "Add the prices from an items array.",
    expression: "$sum(items.price)",
  },
  {
    title: "Count items",
    category: "Functions",
    description: "Count the entries in an items array.",
    expression: "$count(items)",
  },
  {
    title: "Build a summary object",
    category: "Objects",
    description: "Return item count and total price together.",
    expression: '{ "count": $count(items), "total": $sum(items.price) }',
  },
  {
    title: "Get unique values",
    category: "Functions",
    description: "Return each distinct category from the items.",
    expression: "$distinct(items.category)",
  },
  {
    title: "Uppercase text",
    category: "Strings",
    description: "Convert a nested name to uppercase.",
    expression: "$uppercase(customer.name)",
  },
];
const filteredExamples = computed(() => {
  const search = exampleSearch.value.trim().toLowerCase();
  if (!search) return examples;
  return examples.filter((example) =>
    [
      example.title,
      example.category,
      example.description,
      example.expression,
    ].some((value) => value.toLowerCase().includes(search)),
  );
});

const cachedSchema = ref(null);

const inputEditorContainer = ref(null);
const editorContainer = ref(null);
const resultContainer = ref(null);
const detachedEditorContainer = ref(null);
let inputEditor, queryEditor, resultEditor, monacoInstance;
let worker = null;
const LARGE_INPUT_THRESHOLD = 500000;
let latestRunId = 0;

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
const floatingPos = ref({ x: 150, y: 150 });
const floatingStyle = ref({ top: "150px", left: "150px" });

const startDrag = (e) => {
  if (e.target.closest(".floating-header")) {
    const startX = e.clientX - floatingPos.value.x;
    const startY = e.clientY - floatingPos.value.y;
    const move = (m) => {
      floatingPos.value.x = m.clientX - startX;
      floatingPos.value.y = m.clientY - startY;
      floatingStyle.value = {
        top: `${floatingPos.value.y}px`,
        left: `${floatingPos.value.x}px`,
      };
    };
    const up = () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", up);
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
  }
};

const initWorker = () => {
  worker = new Worker(new URL("./jsonata.worker.js", import.meta.url), {
    type: "module",
  });
  worker.onmessage = (e) => {
    if (e.data.requestId !== latestRunId) return;
    isLoading.value = false;
    if (e.data.success) {
      result.value = e.data.result;
      resultEditor?.setValue(result.value);
      error.value = null;
    } else {
      error.value = e.data.error;
      result.value = "";
      resultEditor?.setValue("");
    }
  };
  worker.onerror = (e) => {
    isLoading.value = false;
    error.value = e.message || "Large-data processing failed";
    result.value = "";
    resultEditor?.setValue("");
  };
};

const runQuery = async (requestId) => {
  const trimmed = inputData.value.trim();
  if (!trimmed || !expression.value) {
    error.value = null;
    isLoading.value = false;
    return;
  }
  try {
    if (trimmed.length < LARGE_INPUT_THRESHOLD) {
      const sourceJson = JSON.parse(trimmed);
      const query = jsonata(expression.value);
      const output = await query.evaluate(sourceJson);
      if (requestId !== latestRunId) return;
      result.value = JSON.stringify(output, null, 2) ?? "undefined";
      resultEditor?.setValue(result.value);
      error.value = null;
      isLoading.value = false;
    } else {
      isLoading.value = true;
      loadingMessage.value = "Transforming Large Data...";
      worker.postMessage({
        jsonString: trimmed,
        expression: expression.value,
        requestId,
      });
    }

    if (expression.value !== "$" && !history.value.includes(expression.value)) {
      history.value.unshift(expression.value);
      if (history.value.length > 20) history.value.pop();
      localStorage.setItem("jsonata_history_v3", JSON.stringify(history.value));
    }
  } catch (e) {
    if (requestId !== latestRunId) return;
    error.value = e.message;
    result.value = "";
    resultEditor?.setValue("");
    isLoading.value = false;
  }
};

let debounceTimer, schemaTimer;
watch(inputData, (newVal) => {
  clearTimeout(schemaTimer);
  if (newVal.length >= LARGE_INPUT_THRESHOLD) {
    cachedSchema.value = null;
    return;
  }
  schemaTimer = setTimeout(() => {
    try {
      cachedSchema.value = JSON.parse(newVal);
    } catch {
      cachedSchema.value = null;
    }
  }, 1000);
});

watch([inputData, expression], () => {
  clearTimeout(debounceTimer);
  const requestId = ++latestRunId;
  debounceTimer = setTimeout(() => runQuery(requestId), 600);
});

const getDynamicSuggestions = (pathText, range) => {
  if (!cachedSchema.value) return [];
  const parts = pathText.split(".").filter((p) => p !== "" && p !== "$");
  let current = cachedSchema.value;

  try {
    for (const part of parts) {
      const cleanKey = part.replace(/`/g, "");
      if (current && typeof current === "object") {
        current = Array.isArray(current[cleanKey])
          ? current[cleanKey][0]
          : current[cleanKey];
      } else break;
    }
  } catch {
    current = null;
  }

  if (!current || typeof current !== "object") return [];

  return Object.keys(current).map((key) => ({
    label: key,
    kind: monacoInstance.languages.CompletionItemKind.Field,
    insertText: key.includes(" ") ? "`" + key + "`" : key,
    range: range,
    detail: Array.isArray(current[key]) ? "Array" : typeof current[key],
  }));
};

onMounted(() => {
  initWorker();
  monacoInstance = monaco;
  hasSavedWorkspace.value = localStorage.getItem(WORKSPACE_STORAGE_KEY) !== null;

  monacoInstance.languages.registerCompletionItemProvider("javascript", {
    triggerCharacters: ["."],
    provideCompletionItems: (model, position) => {
      const textUntilPosition = model.getValueInRange({
        startLineNumber: 1,
        startColumn: 1,
        endLineNumber: position.lineNumber,
        endColumn: position.column,
      });

      const match = textUntilPosition.match(/[\w.`$]+(\.[\w.`]+)*$/);
      const fullPath = match ? match[0] : "";

      const lastPart = fullPath.split(".").pop() || "";
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: position.column - lastPart.length,
        endColumn: position.column,
      };

      const suggestions = getDynamicSuggestions(fullPath, range);

      if (fullPath.indexOf(".") === -1) {
        suggestions.push(
          {
            label: "$sum",
            kind: monacoInstance.languages.CompletionItemKind.Function,
            insertText: "$sum(${1:array})",
            insertTextRules:
              monacoInstance.languages.CompletionItemInsertTextRule
                .InsertAsSnippet,
            range,
          },
          {
            label: "$count",
            kind: monacoInstance.languages.CompletionItemKind.Function,
            insertText: "$count(${1:array})",
            insertTextRules:
              monacoInstance.languages.CompletionItemInsertTextRule
                .InsertAsSnippet,
            range,
          },
        );
      }

      return { suggestions };
    },
  });

  inputEditor = monacoInstance.editor.create(inputEditorContainer.value, {
    theme: isDark.value ? "vs-dark" : "vs-light",
    language: "json",
    automaticLayout: true,
    largeFileOptimizations: true,
    wordWrap: "off",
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
    largeFileOptimizations: true,
    wordWrap: "off",
  });
});

const initQueryEditor = (container) => {
  if (!container || !monacoInstance) return;
  queryEditor?.dispose();
  queryEditor = monacoInstance.editor.create(container, {
    theme: isDark.value ? "vs-dark" : "vs-light",
    value: expression.value,
    language: "javascript",
    automaticLayout: true,
    minimap: { enabled: false },
    fontSize: 13,
    lineNumbers: "off",
  });
  queryEditor.onDidChangeModelContent(() => {
    expression.value = queryEditor.getValue();
  });
};

const handleFileUpload = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  isLoading.value = true;
  const reader = new FileReader();
  reader.onload = (ev) => {
    inputEditor.setValue(ev.target.result);
    isLoading.value = false;
    showOptions.value = false;
  };
  reader.readAsText(file);
};

const beautifyAndClose = () => {
  try {
    inputEditor.setValue(JSON.stringify(JSON.parse(inputData.value), null, 2));
    error.value = null;
  } catch (e) {
    error.value = "Invalid JSON";
  }
  showOptions.value = false;
};

const xmlToAndClose = () => {
  try {
    const cleaned = inputData.value.replace(/<([^>]+)>/g, (m, c) =>
      c.includes("=") ? m : `<${c.trim().replace(/\s+/g, "_")}>`,
    );
    inputEditor.setValue(
      convert.xml2json(cleaned, { compact: true, spaces: 2 }),
    );
    error.value = null;
  } catch (e) {
    error.value = "XML Error";
  }
  showOptions.value = false;
};

const toggleDetach = async () => {
  isDetached.value = !isDetached.value;
  await nextTick();
  initQueryEditor(
    isDetached.value ? detachedEditorContainer.value : editorContainer.value,
  );
};

const toggleThemeAndClose = () => {
  isDark.value = !isDark.value;
  [inputEditor, queryEditor, resultEditor].forEach((ed) => {
    if (ed)
      monacoInstance.editor.setTheme(isDark.value ? "vs-dark" : "vs-light");
  });
  showOptions.value = false;
};

const useExample = (example) => {
  queryEditor?.setValue(example.expression);
  expression.value = example.expression;
  exampleSearch.value = "";
  showExamplesModal.value = false;
};

const saveWorkspace = () => {
  try {
    localStorage.setItem(
      WORKSPACE_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        input: inputEditor?.getValue() ?? inputData.value,
        expression: queryEditor?.getValue() ?? expression.value,
        isDark: isDark.value,
      }),
    );
    hasSavedWorkspace.value = true;
    workspaceStatus.value = "Workspace saved on this device.";
    error.value = null;
  } catch (e) {
    workspaceStatus.value = "";
    error.value = `Could not save workspace: ${e.message}`;
  }
};

const loadWorkspace = () => {
  if (!hasSavedWorkspace.value) return;
  if (!confirm("Load the saved workspace? Current content will be replaced."))
    return;

  try {
    const saved = JSON.parse(localStorage.getItem(WORKSPACE_STORAGE_KEY));
    if (
      saved?.version !== 1 ||
      typeof saved.input !== "string" ||
      typeof saved.expression !== "string" ||
      typeof saved.isDark !== "boolean"
    ) {
      throw new Error("Saved workspace has an invalid format.");
    }

    inputData.value = saved.input;
    expression.value = saved.expression;
    inputEditor?.setValue(saved.input);
    queryEditor?.setValue(saved.expression);
    isDark.value = saved.isDark;
    monacoInstance.editor.setTheme(isDark.value ? "vs-dark" : "vs-light");
    error.value = null;
    workspaceStatus.value = "Workspace loaded.";
  } catch (e) {
    error.value = `Could not load workspace: ${e.message}`;
    workspaceStatus.value = "";
  }
};

const deleteWorkspace = () => {
  if (!hasSavedWorkspace.value) return;
  if (!confirm("Delete the workspace saved on this device?")) return;

  try {
    localStorage.removeItem(WORKSPACE_STORAGE_KEY);
    hasSavedWorkspace.value = false;
    workspaceStatus.value = "Saved workspace deleted.";
    error.value = null;
  } catch (e) {
    error.value = `Could not delete saved workspace: ${e.message}`;
    workspaceStatus.value = "";
  }
};

const copyResult = () => {
  navigator.clipboard.writeText(result.value).then(() => {
    showCopyToast.value = true;
    setTimeout(() => {
      showCopyToast.value = false;
    }, 2000);
  });
};

const clearAndClose = () => {
  if (confirm("Clear all?")) {
    inputEditor.setValue("");
    queryEditor.setValue("$");
    resultEditor.setValue("");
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

onBeforeUnmount(() => {
  clearTimeout(debounceTimer);
  clearTimeout(schemaTimer);
  worker?.terminate();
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
  --err-query: #fd7e14;
  --card-bg: #f1f3f5;
}

.dark-theme {
  --bg-main: #121212;
  --bg-pane: #1e1e1e;
  --text-main: #e0e0e0;
  --border: #333;
  --accent: #0d6efd;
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

.brand {
  font-weight: 800;
  color: var(--accent);
  font-size: 1rem;
}

.nav-error-center {
  flex: 1;
  margin: 0 1.5rem;
  background: var(--err-query);
  color: white;
  border-radius: 6px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  overflow: hidden;
  max-width: 400px;
  height: 32px;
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

.query-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.examples-button {
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 4px 8px;
  color: var(--text-main);
  background: var(--bg-pane);
  font-size: 0.75rem;
  cursor: pointer;
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease;
}

.examples-button:hover {
  background: var(--card-bg);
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

.examples-modal {
  width: min(680px, calc(100vw - 32px));
  max-height: 80vh;
  background: var(--bg-pane);
  border: 1px solid var(--border);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal-header {
  padding: 15px;
  border-bottom: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-description {
  margin: 6px 0 0;
  color: #6c757d;
  font-size: 0.85rem;
}

.modal-body {
  padding: 10px;
  overflow-y: auto;
}

.examples-search {
  padding: 10px 12px 0;
}

.examples-search input {
  box-sizing: border-box;
  width: 100%;
  padding: 9px 10px;
  color: var(--text-main);
  background: var(--bg-main);
  border: 1px solid var(--border);
  border-radius: 6px;
}

.examples-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.example-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  padding: 12px;
  text-align: left;
  color: var(--text-main);
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  cursor: pointer;
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease;
}

.example-card:hover {
  border-color: var(--accent);
}

.example-card-heading {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.example-category {
  color: #6c757d;
  font-size: 0.75rem;
}

.example-description {
  font-size: 0.85rem;
}

.example-expression {
  overflow-wrap: anywhere;
  font-size: 0.8rem;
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

.btn {
  background: var(--bg-pane);
  color: var(--text-main);
  border: 1px solid var(--border);
  padding: 6px 14px;
  cursor: pointer;
  border-radius: 6px;
  font-size: 0.8rem;
  margin-left: 6px;
  transition: 0.2s;
}

.btn:hover {
  background: var(--card-bg);
}

.active-btn {
  background: #198754 !important;
  color: white !important;
  border-color: #198754 !important;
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
  background: #198754;
  color: white;
  border: none;
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 0.75rem;
  cursor: pointer;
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
  min-width: 220px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
  z-index: 2000;
  padding: 4px 0;
}

.dropdown-item {
  width: 100%;
  box-sizing: border-box;
  text-align: left;
  background: none;
  border: none;
  padding: 10px 15px;
  color: var(--text-main);
  font-size: 0.85rem;
  cursor: pointer;
  display: block;
  transition:
    background-color 160ms ease,
    color 160ms ease,
    opacity 160ms ease;
}

.dropdown-item:hover {
  background: var(--accent);
  color: white;
}

.dropdown-item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.workspace-note,
.workspace-status {
  padding: 4px 15px;
  color: #6c757d;
  font-size: 0.72rem;
}

.workspace-status {
  color: var(--accent);
}

.dropdown-divider {
  height: 1px;
  background: var(--border);
  margin: 4px 0;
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
</style>
